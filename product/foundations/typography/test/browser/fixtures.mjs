export const browserFixture = {
  component: 'typography',
  title: 'Typography foundation',
  heading: 'Typography foundation contract',
  ports: {
    web: {
      body: `<section style="color: rgb(30, 60, 90)">
        <p id="neutral" data-vf-typography="label-md">Native paragraph</p>
        <div style="--vf-font-size-sm: 1.25rem">
          <button id="scoped" data-vf-typography="label-md" type="button">Native button</button>
        </div>
        <article data-vf-prose><h2 id="prose">Native prose heading</h2></article>
        <p id="legacy" data-vf-text data-vf-text-variant="label-md">Legacy role</p>
      </section>`,
    },
  },
};
