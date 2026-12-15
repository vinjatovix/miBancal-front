import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getWeatherForecast,
  getWeatherHistory
} from '../../src/services/weather.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import { validateRequest, validateSchema } from '../contract/openApiContract';
import {
  API_URL,
  JSON_HEADERS,
  lastRequest,
  stubFetchError,
  stubFetchOk
} from '../test-utils/stubFetch';
import {
  buildWeatherForecast,
  buildWeatherHistory
} from '../fixtures/weather/buildWeather';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getWeatherForecast', () => {
  it('requests the forecast with latitude and longitude and omits days', async () => {
    const fetchMock = stubFetchOk(buildWeatherForecast());

    await getWeatherForecast({ latitude: 40.4168, longitude: -3.7038 });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/forecast?latitude=40.4168&longitude=-3.7038`
    );
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('includes days when provided', async () => {
    const fetchMock = stubFetchOk(buildWeatherForecast());

    await getWeatherForecast({
      latitude: 40.4168,
      longitude: -3.7038,
      days: 14
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/forecast?latitude=40.4168&longitude=-3.7038&days=14`
    );
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('includes variables as a comma-separated list in stable contract order', async () => {
    const fetchMock = stubFetchOk(buildWeatherForecast());

    await getWeatherForecast({
      latitude: 40.4168,
      longitude: -3.7038,
      variables: ['wind', 'et0', 'leafWetness']
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/forecast?latitude=40.4168&longitude=-3.7038&variables=et0,wind,leafWetness`
    );
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('omits variables parameter when variables array is empty', async () => {
    const fetchMock = stubFetchOk(buildWeatherForecast());

    await getWeatherForecast({
      latitude: 40.4168,
      longitude: -3.7038,
      variables: []
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/forecast?latitude=40.4168&longitude=-3.7038`
    );
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('returns the parsed forecast response', async () => {
    const response = buildWeatherForecast();
    stubFetchOk(response);

    await expect(
      getWeatherForecast({ latitude: 40.4168, longitude: -3.7038 })
    ).resolves.toEqual(response);
  });

  it('produces a response that matches the contract schema', () => {
    expect(
      validateSchema('WeatherForecastResponse', buildWeatherForecast())
    ).toEqual([]);
  });

  it.each([400, 422, 503])(
    'rejects with ApiError on a %i error',
    async (status) => {
      stubFetchError(status, { message: 'error' });

      const error = await getWeatherForecast({
        latitude: 40.4168,
        longitude: -3.7038
      }).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(status);
    }
  );
});

describe('getWeatherHistory', () => {
  it('requests the history with latitude, longitude, from and to', async () => {
    const fetchMock = stubFetchOk(buildWeatherHistory());

    await getWeatherHistory({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05'
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/history?latitude=40.4168&longitude=-3.7038&from=2026-10-01&to=2026-10-05`
    );
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('includes variables as a comma-separated list filtering out forecast-only variables', async () => {
    const fetchMock = stubFetchOk(buildWeatherHistory());

    await getWeatherHistory({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05',
      variables: ['wind', 'precipitationProbability', 'et0', 'leafWetness']
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/history?latitude=40.4168&longitude=-3.7038&from=2026-10-01&to=2026-10-05&variables=et0,wind`
    );
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('omits variables parameter in history when variables array is empty', async () => {
    const fetchMock = stubFetchOk(buildWeatherHistory());

    await getWeatherHistory({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05',
      variables: []
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/history?latitude=40.4168&longitude=-3.7038&from=2026-10-01&to=2026-10-05`
    );
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('omits variables parameter in history when only forecast-exclusive variables are provided', async () => {
    const fetchMock = stubFetchOk(buildWeatherHistory());

    await getWeatherHistory({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05',
      variables: ['precipitationProbability', 'leafWetness']
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toBe(
      `${API_URL}/api/v1/weather/history?latitude=40.4168&longitude=-3.7038&from=2026-10-01&to=2026-10-05`
    );
    expect(validateRequest('get', url)).toEqual([]);
  });

  it('returns a response that matches the contract schema', () => {
    expect(
      validateSchema('WeatherHistoryResponse', buildWeatherHistory())
    ).toEqual([]);
  });

  it('rejects with ApiError on a 422 error', async () => {
    stubFetchError(422, { message: 'invalid range' });

    const error = await getWeatherHistory({
      latitude: 40.4168,
      longitude: -3.7038,
      from: '2026-10-01',
      to: '2026-10-05'
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
  });
});
