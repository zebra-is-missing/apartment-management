import { useEffect, useId, useRef, useState } from "react";

function normalize(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

export default function SearchableFeeSelect({
  label, options, value, onChange, placeholder, emptyMessage, disabled,
}) {
  const id = useId();
  const listId = `${id}-options`;
  const list = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const selected = options.find((option) => option.value === value);
  const keyword = normalize(query.trim());
  const visible = options.filter((option) => normalize(option.label).includes(keyword));
  const active = open ? visible[activeIndex] : null;

  useEffect(() => {
    if (activeIndex >= 0) list.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function expand() {
    setQuery("");
    setActiveIndex(-1);
    setOpen(true);
  }

  function choose(option) {
    onChange(option.value);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        expand();
        setActiveIndex(event.key === "ArrowDown" ? 0 : options.length - 1);
      } else if (visible.length) {
        const next = event.key === "ArrowDown" ? activeIndex + 1 : activeIndex - 1;
        setActiveIndex(next < 0 ? visible.length - 1 : next % visible.length);
      }
    } else if (open && event.key === "Enter") {
      event.preventDefault();
      const option = active ?? (query && visible.length === 1 ? visible[0] : null);
      if (option) choose(option);
    } else if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div className="fee-picker">
      <label htmlFor={id}>{label}</label>
      <div className="fee-picker-control">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
          aria-required="true"
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={open ? query : selected?.label ?? ""}
          onFocus={expand}
          onClick={() => { if (!open) expand(); }}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          onChange={(event) => {
            onChange("");
            setQuery(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
        />
      </div>
      {open && (
        <div className="fee-picker-popup">
          <ul ref={list} id={listId} role="listbox" aria-label={label}>
            {visible.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                data-active={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                {option.label}
              </li>
            ))}
          </ul>
          {!visible.length && <p role="status">{options.length ? "Không tìm thấy kết quả." : emptyMessage}</p>}
        </div>
      )}
    </div>
  );
}
