-- ============================================================================
-- Seen — Search RPCs
-- Keyword, semantic (vector), and similarity search live in the database
-- so a single round trip does the ranking, not the client.
-- ============================================================================

-- Keyword search: ranked full-text search over title/brand/category/tags,
-- with trigram fallback for typos, scoped to the calling user.
create or replace function public.search_items_keyword(
  p_query text,
  p_limit int default 40,
  p_offset int default 0
)
returns setof public.items
language sql
stable
security invoker
as $$
  select *
  from public.items
  where user_id = auth.uid()
    and is_archived = false
    and (
      search_vector @@ websearch_to_tsquery('english', p_query)
      or title ilike '%' || p_query || '%'
      or brand ilike '%' || p_query || '%'
      or similarity(coalesce(title, ''), p_query) > 0.2
    )
  order by
    ts_rank(search_vector, websearch_to_tsquery('english', p_query)) desc,
    created_at desc
  limit p_limit offset p_offset;
$$;

-- Semantic search: cosine similarity over stored embeddings.
create or replace function public.search_items_semantic(
  p_embedding vector(1536),
  p_match_threshold float default 0.72,
  p_limit int default 40
)
returns table (
  item public.items,
  similarity float
)
language sql
stable
security invoker
as $$
  select items, 1 - (embedding <=> p_embedding) as similarity
  from public.items as items
  where user_id = auth.uid()
    and is_archived = false
    and embedding is not null
    and 1 - (embedding <=> p_embedding) > p_match_threshold
  order by embedding <=> p_embedding
  limit p_limit;
$$;

-- Similarity search: "more like this item" using the item's own embedding.
create or replace function public.search_items_similar(
  p_item_id uuid,
  p_limit int default 20
)
returns table (
  item public.items,
  similarity float
)
language sql
stable
security invoker
as $$
  select i.*, 1 - (i.embedding <=> source.embedding) as similarity
  from public.items i
  join public.items source on source.id = p_item_id
  where i.user_id = auth.uid()
    and i.id <> p_item_id
    and i.is_archived = false
    and i.embedding is not null
    and source.embedding is not null
  order by i.embedding <=> source.embedding
  limit p_limit;
$$;

-- Faceted filters: distinct brand / color / category values for the
-- calling user, used to populate search filter chips.
create or replace function public.get_item_facets()
returns table (facet text, value text, count bigint)
language sql
stable
security invoker
as $$
  select 'brand', brand, count(*) from public.items
    where user_id = auth.uid() and brand is not null and is_archived = false
    group by brand
  union all
  select 'category', category, count(*) from public.items
    where user_id = auth.uid() and category is not null and is_archived = false
    group by category
  union all
  select 'color', color, count(*) from public.items
    where user_id = auth.uid() and color is not null and is_archived = false
    group by color
  order by count desc;
$$;
