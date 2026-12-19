import { useEffect, useState } from "react";

export function useTriple(): [number, number, number] {
  return [1, 2, 3];
}

export function ReactBad({ items, html }: { items: string[]; html: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    setCount(items.length);
  }, [items]);
  return (
    <div>
      <b>{count}</b>
      <img src="x.png" />
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {items.map((item, index) => (
        <span key={index}>{item}</span>
      ))}
    </div>
  );
}
