import {
    fireEvent,
    render,
    screen,
} from '@testing-library/react';

import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    useActionActivation,
    type UseActionActivationOptions,
} from './use-action-activation.js';

function TestAction(
    props: UseActionActivationOptions,
) {
    const handleClick = useActionActivation(props);

    return (
        <button
            type="button"
            disabled={props.disabled}
            aria-disabled={props.ariaDisabled}
            onClick={handleClick}
        >
            Execute
        </button>
    );
}

describe('useActionActivation', () => {
    it('executes consumer before internal action', () => {
        const events: string[] = [];

        render(
            <TestAction
                onClick={() => events.push('consumer')}
                onActivate={() => events.push('internal')}
            />,
        );

        fireEvent.click(
            screen.getByRole('button'),
        );

        expect(events).toEqual([
            'consumer',
            'internal',
        ]);
    });

    it('respects consumer cancellation', () => {
        const onActivate = vi.fn();

        render(
            <TestAction
                onClick={(event) => event.preventDefault()}
                onActivate={onActivate}
            />,
        );

        fireEvent.click(
            screen.getByRole('button'),
        );

        expect(onActivate).not.toHaveBeenCalled();
    });

    it('blocks disabled activation', () => {
        const onClick = vi.fn();
        const onActivate = vi.fn();

        render(
            <TestAction
                disabled
                onClick={onClick}
                onActivate={onActivate}
            />,
        );

        fireEvent.click(
            screen.getByRole('button'),
        );

        expect(onClick).not.toHaveBeenCalled();
        expect(onActivate).not.toHaveBeenCalled();
    });

    it('blocks aria-disabled activation', () => {
        const onClick = vi.fn();
        const onActivate = vi.fn();

        render(
            <TestAction
                ariaDisabled
                onClick={onClick}
                onActivate={onActivate}
            />,
        );

        fireEvent.click(
            screen.getByRole('button'),
        );

        expect(onClick).not.toHaveBeenCalled();
        expect(onActivate).not.toHaveBeenCalled();
    });

    it('blocks activation in disabled fieldsets', () => {
        const onActivate = vi.fn();

        render(
            <fieldset disabled>
                <TestAction onActivate={onActivate} />
            </fieldset>,
        );

        fireEvent.click(
            screen.getByRole('button'),
        );

        expect(onActivate).not.toHaveBeenCalled();
    });
});