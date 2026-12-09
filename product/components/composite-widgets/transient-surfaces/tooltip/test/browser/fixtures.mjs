const web =
  '<button id="t" aria-describedby="tip">Info</button><div id="tip" role="tooltip" data-vf-tooltip-content>More information</div>';

const elements = `<p id="additional">Additional context</p>
<vf-tooltip id="first" open-delay="0" close-delay="100" placement="bottom" arrow size="lg">
  <button id="t" data-vf-tooltip-trigger aria-describedby="additional tip">Info</button>
  <div id="tip" role="tooltip" data-vf-tooltip-content hidden>More information</div>
</vf-tooltip>
<vf-tooltip id="second" open-delay="0">
  <button data-vf-tooltip-trigger aria-describedby="second-tip">Second</button>
  <div id="second-tip" role="tooltip" data-vf-tooltip-content hidden>Second description</div>
</vf-tooltip>
<vf-tooltip id="generated" open-delay="0"><button data-vf-tooltip-trigger>Generated</button><div data-vf-tooltip-content hidden>Generated description</div></vf-tooltip>
<button id="outside">Outside</button>`;

export const browserFixture = {
  component: 'tooltip',
  title: 'Tooltip browser fixture',
  heading: 'Tooltip browser fixture',
  ports: {
    web: { body: web },
    react: { story: 'createReactStory' },
    vue: { story: 'createVueStory' },
    angular: { story: 'createAngularStory', selector: 'vf-tooltip-test' },
    elements: { story: 'createElementsStory' },
  },
};

export async function createReactStory() {
  const { createElement: h, Fragment, useEffect } = await import('react');
  const { TooltipRoot, TooltipTrigger, TooltipContent } = await import('@vyrnforge/react/tooltip');
  function Ready() {
    useEffect(() => {
      document.body.dataset.tooltipReady = 'true';
    }, []);
    return null;
  }
  return h(
    Fragment,
    null,
    h(Ready),
    h('p', { id: 'additional' }, 'Additional context'),
    h(
      TooltipRoot,
      { contentId: 'tip', openDelay: 0, closeDelay: 100, placement: 'bottom' },
      h(TooltipTrigger, null, h('button', { id: 't', 'aria-describedby': 'additional' }, 'Info')),
      h(TooltipContent, { arrow: true, size: 'lg' }, 'More information'),
    ),
    h(
      TooltipRoot,
      { openDelay: 0 },
      h(TooltipTrigger, null, h('button', null, 'Second')),
      h(TooltipContent, null, 'Second description'),
    ),
    h(
      TooltipRoot,
      {
        open: false,
        contentId: 'controlled-tip',
        openDelay: 0,
        onOpenChange: (next) => {
          document.body.dataset.tooltipRequest = String(next);
        },
      },
      h(TooltipTrigger, null, h('button', null, 'Controlled')),
      h(TooltipContent, null, 'Controlled description'),
    ),
    h('button', { id: 'outside' }, 'Outside'),
  );
}

export async function createVueStory() {
  const { createSSRApp, h, onMounted } = await import('vue');
  const { TooltipRoot, TooltipTrigger, TooltipContent } = await import('@vyrnforge/vue/tooltip');
  return createSSRApp({
    setup() {
      onMounted(() => {
        document.body.dataset.tooltipReady = 'true';
      });
    },
    render: () =>
      h('div', [
        h('p', { id: 'additional' }, 'Additional context'),
        h(TooltipRoot, { contentId: 'tip', openDelay: 0, closeDelay: 100, placement: 'bottom' }, () => [
          h(TooltipTrigger, null, () => h('button', { id: 't', 'aria-describedby': 'additional' }, 'Info')),
          h(TooltipContent, { arrow: true, size: 'lg' }, () => 'More information'),
        ]),
        h(TooltipRoot, { openDelay: 0 }, () => [
          h(TooltipTrigger, null, () => h('button', null, 'Second')),
          h(TooltipContent, null, () => 'Second description'),
        ]),
        h(
          TooltipRoot,
          {
            modelValue: false,
            contentId: 'controlled-tip',
            openDelay: 0,
            'onUpdate:modelValue': (next) => {
              document.body.dataset.tooltipRequest = String(next);
            },
          },
          () => [
            h(TooltipTrigger, null, () => h('button', null, 'Controlled')),
            h(TooltipContent, null, () => 'Controlled description'),
          ],
        ),
        h('button', { id: 'outside' }, 'Outside'),
      ]),
  });
}

export async function createAngularStory() {
  await import('@angular/compiler');
  const { Component, afterNextRender, signal } = await import('@angular/core');
  const { VfTooltipRootDirective, VfTooltipTriggerDirective, VfTooltipContentDirective } =
    await import('@vyrnforge/angular/tooltip');
  class TooltipTestApp {
    probeDefault = signal(true);
    probeRequests = signal(0);
    probeMounted = signal(false);
    constructor() {
      afterNextRender(() => {
        document.body.dataset.tooltipReady = 'true';
      });
    }
    request(next) {
      document.body.dataset.tooltipRequest = String(next);
    }
  }
  Component({
    selector: 'vf-tooltip-test',
    standalone: true,
    imports: [VfTooltipRootDirective, VfTooltipTriggerDirective, VfTooltipContentDirective],
    template: `<main><h1>Tooltip browser fixture</h1>
      <p id="additional">Additional context</p>
      <div vfTooltipRoot id="first" contentId="tip" [openDelay]="0" [closeDelay]="100" placement="bottom">
        <button id="t" vfTooltipTrigger aria-describedby="additional">Info</button>
        <div vfTooltipContent arrow size="lg">More information</div>
      </div>
      <div vfTooltipRoot id="second" [openDelay]="0">
        <button vfTooltipTrigger>Second</button>
        <div vfTooltipContent>Second description</div>
      </div>
      <div vfTooltipRoot id="controlled" contentId="controlled-tip" [open]="false" [openDelay]="0" (openChange)="request($event)">
        <button vfTooltipTrigger>Controlled</button>
        <div vfTooltipContent>Controlled description</div>
      </div>
      <button id="outside">Outside</button>
    <button id="mount-default-probe" type="button" hidden (click)="probeMounted.set(true)">Mount default probe</button><button id="change-default-probe" type="button" hidden [attr.data-default]="probeDefault()" [attr.data-requests]="probeRequests()" (click)="probeDefault.set(false)">Change default</button>@if (probeMounted()) {<div vfTooltipRoot id="default-probe" contentId="probe-content" [defaultOpen]="probeDefault()" [openDelay]="0" (openChange)="probeRequests.set(probeRequests() + 1)"><button id="probe-trigger" vfTooltipTrigger>Default probe</button><div vfTooltipContent>Default probe description</div></div>}</main>`,
  })(TooltipTestApp);
  return TooltipTestApp;
}

export async function createElementsStory({ client }) {
  return {
    body: elements,
    activate: client
      ? async () => {
          const { defineTooltipElement } = await import('@vyrnforge/elements/tooltip');
          defineTooltipElement();
          document.body.dataset.tooltipReady = 'true';
        }
      : undefined,
  };
}
