import { Autocomplete } from '@vyrnforge/react/combobox';

export function Example() {
  return (
    <Autocomplete
      label="Framework"
      options={['React', 'Angular', 'Vue']}
      emptyText="No matching frameworks"
    />
  );
}
