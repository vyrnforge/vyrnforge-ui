export interface ToggleButtonConnectOptions {
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean, event: MouseEvent) => void;
}

export interface ToggleButtonConnection {
  disconnect(): void;
  getPressed(): boolean;
  setPressed(pressed: boolean): void;
}

export function connectToggleButton(
  button: HTMLButtonElement,
  options: ToggleButtonConnectOptions = {},
): ToggleButtonConnection {
  let pressed = button.getAttribute('aria-pressed') === 'true' || options.defaultPressed === true;

  const render = (): void => {
    button.setAttribute('aria-pressed', String(pressed));
  };
  const handleClick = (event: MouseEvent): void => {
    if (event.defaultPrevented) return;
    if (button.matches(':disabled') || button.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    pressed = !pressed;
    render();
    options.onPressedChange?.(pressed, event);
  };

  render();
  button.addEventListener('click', handleClick);
  return {
    disconnect() {
      button.removeEventListener('click', handleClick);
    },
    getPressed() {
      return pressed;
    },
    setPressed(nextPressed: boolean) {
      pressed = nextPressed;
      render();
    },
  };
}
