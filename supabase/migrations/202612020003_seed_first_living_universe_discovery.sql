-- First rotating Observatory anomaly: available for seven days after this migration is applied.
-- Idempotent by slug so re-running this seed never resets its live window or player discoveries.

insert into public.bt_world_events (
  slug, title, summary, world_key, event_kind, status, starts_at, ends_at, payload
)
values (
  'the-missing-star',
  'The Missing Star',
  'A strange point of light has appeared among the Observatory constellations.',
  'observatory',
  'secret',
  'active',
  now(),
  now() + interval '7 days',
  jsonb_build_object(
    'display_title', 'Something is out of place in the sky',
    'prompt', 'One point of light does not belong to any of the four constellations. Take a closer look and investigate the signal.',
    'discoveries', jsonb_build_array(
      jsonb_build_object('key', 'missing-star', 'label', 'The extra star')
    )
  )
)
on conflict (slug) do nothing;
