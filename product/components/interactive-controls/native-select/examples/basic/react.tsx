import { NativeSelect } from '@vyrnforge/react/native-select';

export function Example() {
  return (
    <>
      <label htmlFor="region">Region</label>
      <NativeSelect id="region" name="region" defaultValue="id" fieldSize="md">
        <option value="id">Indonesia</option>
        <option value="sg">Singapore</option>
        <option value="my">Malaysia</option>
      </NativeSelect>
    </>
  );
}
