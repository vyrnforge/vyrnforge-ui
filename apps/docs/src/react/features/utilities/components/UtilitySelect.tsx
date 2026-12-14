import { Flow } from '@vyrnforge/react/layout';
import { NativeSelect } from '@vyrnforge/react/native-select';
export type UtilityChoice<T extends string> = readonly [T, string];
export function UtilitySelect<T extends string>({id,label,value,onChange,options,disabled=false}: {id:string;label:string;value:T;onChange:(value:T)=>void;options:readonly UtilityChoice<T>[];disabled?:boolean}) {
  return <Flow gap="xs"><label htmlFor={id}>{label}</label>
    <NativeSelect id={id} value={value} disabled={disabled} onChange={event=>{
      const selected = options.find(([key])=>key===event.currentTarget.value);
      if(selected) onChange(selected[0]);
    }}>{options.map(([key,title])=><option key={key} value={key}>{title}</option>)}</NativeSelect>
  </Flow>;
}
