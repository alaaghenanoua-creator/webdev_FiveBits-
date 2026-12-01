# Ishara directory structure

- HTML directory pages remain at the project root.
- Directory styles and JavaScript are under `assets/`.
- Existing seed/data files remain under `assets/js/data/` because the
  interpreters, providers, and courses scripts depend on them.
- `shared/features/` is reserved for genuinely shared provider/course logic.
- The original `images/` directory and Git metadata are preserved.

Note: the HTML files still reference `assets/js/script.js` where they
previously referenced `js/script.js`. That file was not present in the
uploaded archive, so it has not been invented or recreated.
