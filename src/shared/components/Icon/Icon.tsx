import type React from 'react';

import './icon.css';
import {
  ICON_ALIASES,
  type IconAlias,
  type IconName,
  SHELL_GLYPHS,
  type ShellIconName
} from './iconPaths';
import spriteUrl from './iconSprite.svg';

type BaseIconProps = {
  readonly name: IconName;
  readonly className?: string;
};

export type DecorativeIconProps = BaseIconProps & {
  readonly decorative: true;
  readonly label?: never;
};

export type SemanticIconProps = BaseIconProps & {
  readonly label: string;
  readonly decorative?: never;
};

export type IconProps = DecorativeIconProps | SemanticIconProps;

function isAlias(name: IconName): name is IconAlias {
  return Object.hasOwn(ICON_ALIASES, name);
}

function isShellIcon(name: IconName): name is ShellIconName {
  return Object.hasOwn(SHELL_GLYPHS, name);
}

function glyphOf(name: IconName): React.JSX.Element {
  const target: IconName = isAlias(name) ? ICON_ALIASES[name] : name;
  if (isShellIcon(target)) return SHELL_GLYPHS[target];
  return <use href={`${spriteUrl}#${target}`} />;
}

export default function Icon(props: IconProps): React.JSX.Element {
  const { name, className, decorative, label } = props;
  const classes = className ? `icon ${className}` : 'icon';
  const glyph = glyphOf(name);

  if (decorative) {
    return (
      <svg
        className={classes}
        viewBox="0 0 36 36"
        width="1.25em"
        height="1.25em"
        focusable="false"
        aria-hidden="true"
      >
        {glyph}
      </svg>
    );
  }

  return (
    <svg
      className={classes}
      viewBox="0 0 36 36"
      width="1.25em"
      height="1.25em"
      focusable="false"
      role="img"
      aria-label={label}
    >
      {glyph}
    </svg>
  );
}
