alter table assets drop constraint assets_role_check;
alter table assets add constraint assets_role_check
  check (role in ('upload', 'image', 'video', 'thumbnail', 'screenshot', 'archive'));
