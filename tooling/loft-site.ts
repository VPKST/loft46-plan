import type { Adapter } from '@sveltejs/kit';
import { writeFileSync } from 'node:fs';

/** The editor and viewer are browser apps; their local saves need no API server. */
export const loftSite: Adapter = {
  name: 'loft-static',
  async adapt(builder) {
    const out = 'dist';
    builder.rimraf(out);
    builder.generateEnvModule();
    builder.writeClient(out);
    builder.writePrerendered(out);
    // Historical camera plates and retired render thumbnails have no public album entries.
    builder.rimraf(out + '/loft/concepts/plates');
    builder.rimraf(out + '/loft/concepts/previews');
    // A project site opens the model. The complete project library lives at /projects/.
    writeFileSync(out + '/index.html', '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0;url=./view/"><title>Лофт 46 м²</title><a href="./view/">Открыть модель лофта</a></html>');
    writeFileSync(out + '/.nojekyll', '');
  }
};
