import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import WeatherVariableSelector from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherVariableSelector';
import { t } from '../../../../../../src/i18n/core/t';

describe('WeatherVariableSelector', () => {
  it('renders an accessible group with all forecast-applicable variables', () => {
    render(
      <WeatherVariableSelector
        endpoint="forecast"
        selectedVariables={['et0', 'wind']}
        onToggle={vi.fn()}
      />
    );

    const group = screen.getByRole('group', {
      name: t('weather.selector.group')
    });
    expect(group).toBeInTheDocument();

    const groupWithin = within(group);
    expect(
      groupWithin.getByRole('checkbox', {
        name: t('weather.variables.et0')
      })
    ).toBeChecked();
    expect(
      groupWithin.getByRole('checkbox', {
        name: t('weather.variables.wind')
      })
    ).toBeChecked();
    expect(
      groupWithin.getByRole('checkbox', {
        name: t('weather.variables.relativeHumidity')
      })
    ).not.toBeChecked();
    expect(
      groupWithin.getByRole('checkbox', {
        name: t('weather.variables.precipitationProbability')
      })
    ).toBeInTheDocument();
  });

  it('excludes forecast-only variables when endpoint is history', () => {
    render(
      <WeatherVariableSelector
        endpoint="history"
        selectedVariables={['et0']}
        onToggle={vi.fn()}
      />
    );

    const group = screen.getByRole('group', {
      name: t('weather.selector.group')
    });
    const groupWithin = within(group);

    expect(
      groupWithin.queryByRole('checkbox', {
        name: t('weather.variables.precipitationProbability')
      })
    ).not.toBeInTheDocument();
    expect(
      groupWithin.queryByRole('checkbox', {
        name: t('weather.variables.leafWetness')
      })
    ).not.toBeInTheDocument();
  });

  it('calls onToggle when a variable is clicked', async () => {
    const user = userEvent.setup();
    const handleToggle = vi.fn();

    render(
      <WeatherVariableSelector
        endpoint="forecast"
        selectedVariables={['et0']}
        onToggle={handleToggle}
      />
    );

    const group = screen.getByRole('group', {
      name: t('weather.selector.group')
    });
    const vpdCheckbox = within(group).getByRole('checkbox', {
      name: t('weather.variables.vpd')
    });

    await user.click(vpdCheckbox);

    expect(handleToggle).toHaveBeenCalledWith('vpd');
  });

  it('calls onClear when clear button is clicked', async () => {
    const user = userEvent.setup();
    const handleClear = vi.fn();

    render(
      <WeatherVariableSelector
        endpoint="forecast"
        selectedVariables={['et0', 'wind']}
        onToggle={vi.fn()}
        onClear={handleClear}
      />
    );

    const clearButton = screen.getByRole('button', {
      name: t('weather.selector.clear')
    });

    await user.click(clearButton);

    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it('calls onResetDefault when default button is clicked', async () => {
    const user = userEvent.setup();
    const handleReset = vi.fn();

    render(
      <WeatherVariableSelector
        endpoint="forecast"
        selectedVariables={[]}
        onToggle={vi.fn()}
        onResetDefault={handleReset}
      />
    );

    const resetButton = screen.getByRole('button', {
      name: t('weather.selector.default')
    });

    await user.click(resetButton);

    expect(handleReset).toHaveBeenCalledTimes(1);
  });
});
