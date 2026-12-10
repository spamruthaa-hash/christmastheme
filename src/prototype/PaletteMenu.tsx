import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { dotPaletteOptions, getPaletteOption, type DotPalette } from './palette'

type PaletteMenuProps = {
  value: DotPalette
  onChange: (palette: DotPalette) => void
}

export default function PaletteMenu({ value, onChange }: PaletteMenuProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()
  const current = getPaletteOption(value)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (open) listRef.current?.focus()
  }, [open])

  const openMenu = () => {
    setActiveIndex(
      Math.max(0, dotPaletteOptions.findIndex((option) => option.id === value)),
    )
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const choose = (palette: DotPalette) => {
    onChange(palette)
    close()
  }

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu()
    }
  }

  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const count = dotPaletteOptions.length
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (index + 1) % count)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (index - 1 + count) % count)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(dotPaletteOptions[activeIndex].id)
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  return (
    <div ref={rootRef} className="palette-menu">
      <button
        ref={buttonRef}
        type="button"
        className={`palette-menu__trigger${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Artwork colour: ${current.label}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onButtonKeyDown}
      >
        <span
          className="palette-menu__swatch"
          style={{ background: current.swatch }}
          aria-hidden="true"
        />
        <span className="palette-menu__label">{current.label}</span>
        <svg
          className="palette-menu__chevron"
          viewBox="0 0 12 8"
          width="12"
          height="8"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M1 1.5L6 6.5L11 1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <ul
          ref={listRef}
          id={listId}
          className="palette-menu__list"
          role="listbox"
          aria-label="Artwork colour"
          tabIndex={-1}
          aria-activedescendant={`${listId}-${dotPaletteOptions[activeIndex].id}`}
          onKeyDown={onListKeyDown}
        >
          {dotPaletteOptions.map((option, index) => {
            const selected = option.id === value
            return (
              <li
                key={option.id}
                id={`${listId}-${option.id}`}
                role="option"
                aria-selected={selected}
                className={`palette-menu__option${selected ? ' is-selected' : ''}${
                  index === activeIndex ? ' is-active' : ''
                }`}
                onPointerEnter={() => setActiveIndex(index)}
                onClick={() => choose(option.id)}
              >
                <span
                  className="palette-menu__swatch"
                  style={{ background: option.swatch }}
                  aria-hidden="true"
                />
                <span className="palette-menu__label">{option.label}</span>
                {selected ? (
                  <svg
                    className="palette-menu__check"
                    viewBox="0 0 16 16"
                    width="14"
                    height="14"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M3 8.5L6.5 12L13 4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
