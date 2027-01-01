-- The time zone of the browser that made the workspace. It counts until the store saves its own, with the price rule. Older workspaces have none, and we don't guess.
alter table workspace add column first_zone text;
