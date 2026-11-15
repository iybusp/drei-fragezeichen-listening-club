WITH agg AS (
  SELECT DISTINCT ON (user_id, episode_number)
    id AS keep_id, user_id, episode_number,
    (SELECT l2.rating FROM public.logs l2 WHERE l2.user_id = l.user_id AND l2.episode_number = l.episode_number AND l2.rating IS NOT NULL ORDER BY l2.listened_on DESC, l2.created_at DESC LIMIT 1) AS rating,
    (SELECT l2.review FROM public.logs l2 WHERE l2.user_id = l.user_id AND l2.episode_number = l.episode_number AND l2.review IS NOT NULL ORDER BY l2.listened_on DESC, l2.created_at DESC LIMIT 1) AS review,
    (SELECT bool_or(l2.liked) FROM public.logs l2 WHERE l2.user_id = l.user_id AND l2.episode_number = l.episode_number) AS liked
  FROM public.logs l
  ORDER BY user_id, episode_number, listened_on DESC, created_at DESC
)
UPDATE public.logs t SET rating = agg.rating, review = agg.review, liked = agg.liked
FROM agg WHERE t.id = agg.keep_id;

DELETE FROM public.logs t
WHERE t.id NOT IN (
  SELECT DISTINCT ON (user_id, episode_number) id
  FROM public.logs
  ORDER BY user_id, episode_number, listened_on DESC, created_at DESC
);

ALTER TABLE public.logs ADD CONSTRAINT logs_user_episode_unique UNIQUE (user_id, episode_number);

DELETE FROM public.favorites WHERE position > 3;
ALTER TABLE public.favorites ADD CONSTRAINT favorites_position_1_3 CHECK (position BETWEEN 1 AND 3);