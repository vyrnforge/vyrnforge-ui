export const ACTION_CONTENT_TEMPLATE = `
    <span data-vf-action-leading>
        <span data-vf-action-leading-content>
            <ng-content select="[vfActionLeading]" />
        </span>

        <span
            data-vf-action-loader
            aria-hidden="true"
        ></span>
    </span>

    <span data-vf-action-content>
        <ng-content />
    </span>

    <span data-vf-action-trailing>
        <ng-content select="[vfActionTrailing]" />
    </span>

    <span
        data-vf-action-loader
        aria-hidden="true"
    ></span>
`;