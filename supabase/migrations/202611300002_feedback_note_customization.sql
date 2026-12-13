-- Allow each community member to choose the color and paper style of their sticky note.
alter table public.site_feedback
  add column if not exists note_color text not null default 'sunshine'
    check (note_color in ('sunshine','lavender','mint','sky','peach','rose')),
  add column if not exists note_style text not null default 'classic'
    check (note_style in ('classic','lined','grid','dotted','taped'));
