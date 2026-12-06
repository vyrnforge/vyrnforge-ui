import { Link } from '@vyrnforge/react/link';

export function Example() {
  return (
    <>
      <Link href="#details">Read details</Link>
      <p id="details">A local destination.</p>
    </>
  );
}
