import { Select } from '@vyrnforge/react/select';

export function Example() {
  return (
    <Select
      label="Country"
      name="country"
      placeholder="Choose a country"
      options={[
        { value: 'id', label: 'Indonesia' },
        { value: 'sg', label: 'Singapore' },
        { value: 'my', label: 'Malaysia' },
      ]}
      clearable
      clearLabel="Clear country"
    />
  );
}
