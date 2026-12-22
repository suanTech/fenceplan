import assert from 'node:assert/strict';
import { ESLint } from 'eslint';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { misplacedStylesheets } from './stylesheets.mjs';

const eslint = new ESLint();
const rule = 'fenceplan/ui-styling';
let checks = 0;

async function check(filePath, source, forbidden) {
  if (source.includes('<Button')) {
    const component = 'import Button from "./Button.svelte";';
    source = source.includes('<script>')
      ? source.replace('<script>', '<script>' + component)
      : '<script>' + component + '</script>' + source;
  }
  const [result] = await eslint.lintText(source, { filePath });
  const errors = result.messages.filter((message) => message.severity === 2);
  const context = JSON.stringify({ filePath, source, messages: result.messages });
  assert(!result.messages.some((message) => message.fatal || !message.ruleId), context);
  assert.equal(
    errors.some((message) => message.ruleId === rule),
    forbidden,
    context,
  );
  if (!forbidden) assert.deepEqual(errors, [], context);
  checks++;
}

const components = [
  '<Button --green="#ff0000" />',
  '<script>const rel = "stylesheet";</script><svelte:head><link {rel} href="/styles.css" /></svelte:head>',
  '<svelte:head><link {...{rel:"stylesheet", href:"https://example.com/a.css"}} /></svelte:head>',
  '<svelte:head><link {...{rel:"alternate StyleSheet"}} href="/site.css" /></svelte:head>',
  '<script>function fade(){return {duration:100, css:t=>"opacity: "+t}}</script><div transition:fade></div>',
  '<svg><linearGradient id="paint"><stop stop-color="red" /></linearGradient></svg>',
  '<svg><stop {...{"stop-opacity":0.6}} /></svg>',
  '<svg><path {...{fill:"red"}} /></svg>',
  '<svg><path {...{["stroke"]:"blue"}} /></svg>',
  '<svg><circle {...{"fill-opacity":0.4}} /></svg>',
  '<script>export let className = "";</script><p>{className}</p>',
  '<script>let { tone } = $props();</script><Button class={["base", tone && "highlighted"]} />',
  '<script>let { active } = $props();</script><div class:active></div>',
  '<style>p { color: red }</style><p>Bay</p>',
  '<div style="color: red"></div>',
  '<div style:width={10}></div>',
  '<div class="bay"></div>',
  '<div class:chosen={true}></div>',
  '<div class={["bay", {chosen: true}]}></div>',
  '<Button class={["bay", Date.now() && "selected"]}/>',
  '<Button className="bay" />',
  '<Button wrapperClass="bay" />',
  '<Button {...{class:"bay"}} />',
  '<script>let props = $props();</script><Button {...props} />',
  '<script>let {class: name} = $props();</script><p>{name}</p>',
  '<script>let {className} = $props();</script><Button {className}/>',
  '<script lang="ts">const value: string = "md:hover:bg-red-500";</script><p>{value}</p>',
  '<script>import "./other.css";</script>',
  '<svelte:head><link rel="stylesheet" href="/other.css" /></svelte:head>',
  '<svg><path fill="red" stroke="black" /></svg>',
];
const scripts = [
  'export const options = [`bay flex`, `bay hidden`];',
  'export const options = ["bay flex", "bay hidden"];',
  'export function resize(el:Element){el.animate({fontSize:["10px","20px"]},1000)}',
  'export function resize(el:Element){el.animate([{letterSpacing:"1px"},{letterSpacing:"2px"}],1000)}',
  'export const options = ["row-wrapper hidden"];',
  'export const options = ["rowWrapper flex"];',
  'export const layout = ["bay flex", "rowWrapper hidden"];',
  'export const layout = ["bay flex"];',
  'export const layout = ["rowWrapper hidden"];',
  'export function fade(el:Element){const frames=[{opacity:0},{opacity:1}]; el.animate(frames,1000)}',
  'export function fade(el:Element){const frames={transform:["scale(2)","none"]}; el.animate(frames,1000)}',
  'export function fade(){return {duration:100,css(t:number){return "opacity: "+t}}}',
  'document.body.setAttribute("stop-color","red");',
  'export const fade = new KeyframeEffect(document.body, [{opacity:0}],100);',
  'export const sheet = new CSSStyleSheet();',
  'export function fade(el:HTMLElement){el.animate([{opacity:0},{opacity:1}],100);}',
  'import.meta.glob("./*.css", { eager: true });',
  'import.meta.glob(["./*.ts", "./*.scss"]);',
  'import.meta.glob("./*.{css,js}");',
  'document.body.animate([{opacity:0},{opacity:1}], 100);',
  'document.body["animate"]({transform:["none","scale(2)"]},100);',
  'document.querySelector("main")?.animate({opacity:[0,1]},100);',
  'document.body.setAttribute("stroke-opacity","0.5");',
  'import "./other.css";',
  'import "tailwindcss";',
  'export const load = (name:string) => import(`./${name}.css`);',
  'document.body.setAttribute("Class", "bay");',
  'document.body.style.cssText = "color:red";',
  'document.body.innerHTML = `<span class="bay"></span>`;',
  'import theme from "./other.module.css?inline"; export {theme};',
  'export * from "./other.scss";',
  'export const load = () => import("./other.css");',
  'export const utility = "px-4";',
  'export const utility = "flex items-center gap-2";',
  'export const variants = ["sm:hover:text-red-500", "w-[17px]"];',
  'export const utility = `grid ${Date.now() ? "chosen" : ""}`;',
  'export const utility = "text-" + "sm";',
  'export const options = {className:"bay"};',
  'document.body.style.color = "red";',
  'document.body["style"].setProperty("--bay", "red");',
  'Object.assign(document.body.style, {color:"red"});',
  'document.body.className = "bay";',
  'document.body.classList.toggle("chosen");',
  'document.body.setAttribute("style", "color:red");',
  'document.body.setAttributeNS(null, "class", "bay");',
  'document.createElement("style");',
  'document.styleSheets[0].insertRule("p { color: red }");',
];
for (const [extension, cases] of [
  ['svelte', components],
  ['ts', scripts],
]) {
  for (const source of cases) {
    await check('src/routes/Fixture.' + extension, source, true);
    await check('src/lib/ui/Fixture.' + extension, source, false);
  }
}
await check(
  'shared/format.ts',
  'export function tick(clock: {animate(o:{time:number}):void}) {clock.animate({time:2})}',
  false,
);
await check('shared/format.ts', 'export const label = "The sticky summary";', false);
await check(
  'src/routes/example.svelte',
  '<svelte:head><link {...{rel:"icon",href:"/icon.png"}} /></svelte:head>',
  false,
);
await check(
  'shared/copy.ts',
  'export const instructions=["Keep hidden", "The drawing is visible", "The sticky summary"];',
  false,
);
await check(
  'src/routes/Icon.svelte',
  '<script>const rel="icon";</script><svelte:head><link {rel} href="/icon.png" /></svelte:head>',
  false,
);
await check('shared/copy.ts', 'export const labels=["keep hidden", "keep visible"];', false);
await check('shared/copy.ts', 'export const labels=["keep hidden", "stay visible"];', false);
await check('shared/copy.ts', 'export const formats={css:"text/css",html:"text/html"};', false);
await check(
  'shared/clock.ts',
  'export function tick(clock:{animate(data:unknown):void}){const frames=[{time:0},{time:1}];clock.animate(frames)}',
  false,
);
const sharedStyle = 'document.body.style.color = "red";';
await check('shared/format.ts', sharedStyle, true);
await check('src/lib/ui/format.ts', sharedStyle, false);
await check('shared/format.ts', 'export const data = {color:"red",opacity:1,fill:12};', false);
await check(
  'shared/format.ts',
  'export const load = import.meta.glob("./*.json",{eager:true});',
  false,
);
await check(
  'shared/format.ts',
  'export function tick(clock: { animate(t:number):void }) { clock.animate(42); }',
  false,
);
await check('shared/view.svelte', '<svg><path {...{d:"M0 0H1"}} /></svg>', false);
const entry = '<script>import "../lib/ui/theme.css";</script>';
await check('src/routes/+layout.svelte', entry, false);
await check('src/routes/+layout.svelte', '<script>import "$lib/ui/theme.css";</script>', false);
await check(
  'src/routes/+layout.svelte',
  '<script>import "../lib/ui/theme.css?inline";</script>',
  true,
);
await check('src/routes/+layout.svelte', entry + '<style>p {color:red}</style><p>Bay</p>', true);
await check('src/routes/+page.svelte', '<Button {...{disabled:true}} />', false);
await check('src/routes/+layout.svelte', entry + '<div class="bay"></div>', true);
await check('src/routes/+layout.svelte', '<script>import "../lib/ui/other.css";</script>', true);
await check('src/routes/+page.svelte', entry, true);
await check(
  'src/routes/nested/+layout.svelte',
  '<script>import "../../lib/ui/theme.css";</script>',
  true,
);
await check('src/lib/features/width.js', 'export const choice = "font-semibold";', true);
await check('src/lib/ui-extra/not-ui.mts', 'document.body.classList.add("bay");', true);
await check('src/app.html', '<body style="color:red"></body>', true);
await check(
  'src/routes/+page.svelte',
  '<!-- class="fake" --><Button variant="primary" disabled={false}>Add bay</Button>',
  false,
);
await check(
  'src/lib/model/geometry.ts',
  '// "p-4"\nexport const label = "Select a width to edit it."; export const width=42;',
  false,
);
await check(
  'src/lib/model/geometry.ts',
  'export function update(el: HTMLElement) { el.setAttribute("aria-label", "Bay"); }',
  false,
);

await check('src/lib/view.tsx', 'export const view = <div className="bay" />;', true);
await check('src/lib/ui/view.tsx', 'export const view = <div className="bay" />;', false);

const root = mkdtempSync(join(tmpdir(), 'fenceplan-css-'));
try {
  const forbidden = [
    'src/routes/page.css',
    'src/lib/ui-extra/theme.css',
    'static/site.css',
    'src/features/card.module.scss',
    'global.css',
    'src/.hidden.css',
    'src/lib/.private/view.CSS',
  ];
  for (const file of [
    ...forbidden,
    'src/lib/ui/theme.css',
    'src/lib/ui/shared/card.css',
    'build/generated.css',
    'node_modules/pkg/package.css',
  ]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), 'p {color:red}');
  }
  assert.deepEqual(misplacedStylesheets(root).sort(), forbidden.sort());
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log(`Styling boundary passed ${checks} parser fixtures and the stylesheet tree check.`);
