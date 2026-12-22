alter table items add column require_page_capture boolean not null default false
  check (kind = 'link' or not require_page_capture);
