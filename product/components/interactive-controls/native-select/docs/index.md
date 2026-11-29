# NativeSelect

NativeSelect preserves the browser-owned HTML select picker, options, keyboard behavior, form association, validation and reset. Use it when native presentation is sufficient. Rich content, a themed dropdown and independently managed clear actions belong to Select.

## Basic usage

```tsx
import { NativeSelect } from '@vyrnforge/react/native-select';

<label htmlFor="country">Country</label>
<NativeSelect id="country" name="country" defaultValue="" required>
  <option value="">Choose a country</option>
  <option value="id">Indonesia</option>
  <option value="sg">Singapore</option>
</NativeSelect>
```

Use fieldSize sm, md or lg independently of the native HTML size attribute. Omit fieldSize for inherited default density. Use outlined, filled or underlined variants and fullWidth when the layout requires it. NativeSelect retains native children, value/defaultValue, onChange, disabled, required, form, multiple and ref behavior. HTML select has no readOnly attribute; do not simulate it by disabling a value that must be submitted.

## Theme customization

Use shared editor tokens through createTheme, ThemeScope or tokenStyle. Native picker content and browser-specific presentation remain platform-owned. Browser-conditioned React imports deliver CSS in supported bundlers; server-only or Native Web consumption follows the explicit Web stylesheet contract.
