import React from "react";

type Props = {
  value: boolean;
  onChange: (v: boolean) => void;
};

const FavoritesToggle: React.FC<Props> = ({ value, onChange }) => (
  <label className="flex items-center gap-1 text-xs">
    <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} />
    Show favorites only
  </label>
);

export default FavoritesToggle;