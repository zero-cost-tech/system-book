import {test,expect} from 'vitest';
import {svgoOptimizer} from 'astro/config';

test('оптимизатор Astro применяет стиль только к подходящему пути SVG',async()=>{
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">'
    +'<style>.item > path[data-active="yes"]{fill:#123456}</style>'
    +'<g class="item"><path data-active="yes" d="M0 0h8v8H0z"/><path d="M8 8h8v8H8z"/></g></svg>';
  const result=await svgoOptimizer().optimize(svg,'local.svg');
  expect(result).toContain('viewBox="0 0 16 16"');
  const paths=result.match(/<path[^>]+>/g);
  expect(paths).toHaveLength(2);
  expect(paths?.[0]).toContain('#123456');
  expect(paths?.[1]).not.toContain('#123456');
});
