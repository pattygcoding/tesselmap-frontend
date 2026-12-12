import type { MicrostateSpec } from '../lib/contract/mapContract';

/**
 * Sovereign microstates, tiny island nations, and prominent small territories
 * rendered with clickable circular callout pins on top of the world map so they
 * can be painted and inspected cleanly at any zoom level (MapChart-style).
 *
 * Includes Tuvalu (TUV) and Gibraltar (GIB) which are below the Natural Earth
 * 50m polygon threshold, ensuring every UN microstate is paintable.
 */
export const MICROSTATES: MicrostateSpec[] = [
  // Europe
  { iso3: 'AND', name: 'Andorra', lon: 1.5218, lat: 42.5063, regionGroup: 'Europe' },
  { iso3: 'LIE', name: 'Liechtenstein', lon: 9.5554, lat: 47.166, regionGroup: 'Europe' },
  { iso3: 'LUX', name: 'Luxembourg', lon: 6.1296, lat: 49.8153, regionGroup: 'Europe' },
  { iso3: 'MCO', name: 'Monaco', lon: 7.4246, lat: 43.7384, regionGroup: 'Europe' },
  { iso3: 'MLT', name: 'Malta', lon: 14.3754, lat: 35.9375, regionGroup: 'Europe' },
  { iso3: 'SMR', name: 'San Marino', lon: 12.4578, lat: 43.9424, regionGroup: 'Europe' },
  { iso3: 'VAT', name: 'Vatican City', lon: 12.4534, lat: 41.9029, regionGroup: 'Europe' },
  { iso3: 'GIB', name: 'Gibraltar', lon: -5.3536, lat: 36.1408, regionGroup: 'Europe' },
  { iso3: 'IMN', name: 'Isle of Man', lon: -4.5481, lat: 54.2361, regionGroup: 'Europe' },
  { iso3: 'JEY', name: 'Jersey', lon: -2.1312, lat: 49.2144, regionGroup: 'Europe' },
  { iso3: 'GGY', name: 'Guernsey', lon: -2.5853, lat: 49.4657, regionGroup: 'Europe' },
  { iso3: 'FRO', name: 'Faroe Islands', lon: -6.9118, lat: 61.8926, regionGroup: 'Europe' },

  // Asia & Middle East
  { iso3: 'BHR', name: 'Bahrain', lon: 50.5577, lat: 26.0667, regionGroup: 'Asia & Middle East' },
  { iso3: 'BRN', name: 'Brunei', lon: 114.7277, lat: 4.5353, regionGroup: 'Asia & Middle East' },
  { iso3: 'HKG', name: 'Hong Kong', lon: 114.1694, lat: 22.3193, regionGroup: 'Asia & Middle East' },
  { iso3: 'MAC', name: 'Macao', lon: 113.5439, lat: 22.1987, regionGroup: 'Asia & Middle East' },
  { iso3: 'MDV', name: 'Maldives', lon: 73.2207, lat: 3.2028, regionGroup: 'Asia & Middle East' },
  { iso3: 'SGP', name: 'Singapore', lon: 103.8198, lat: 1.3521, regionGroup: 'Asia & Middle East' },

  // Africa & Indian Ocean
  { iso3: 'COM', name: 'Comoros', lon: 43.3333, lat: -11.6455, regionGroup: 'Africa & Indian Ocean' },
  { iso3: 'CPV', name: 'Cabo Verde', lon: -23.6052, lat: 15.1201, regionGroup: 'Africa & Indian Ocean' },
  { iso3: 'MUS', name: 'Mauritius', lon: 57.5522, lat: -20.3484, regionGroup: 'Africa & Indian Ocean' },
  { iso3: 'STP', name: 'São Tomé and Príncipe', lon: 6.6131, lat: 0.1864, regionGroup: 'Africa & Indian Ocean' },
  { iso3: 'SYC', name: 'Seychelles', lon: 55.492, lat: -4.6796, regionGroup: 'Africa & Indian Ocean' },

  // Caribbean & Atlantic
  { iso3: 'ABW', name: 'Aruba', lon: -69.9683, lat: 12.5211, regionGroup: 'Caribbean' },
  { iso3: 'ATG', name: 'Antigua and Barbuda', lon: -61.7964, lat: 17.0608, regionGroup: 'Caribbean' },
  { iso3: 'BMU', name: 'Bermuda', lon: -64.7505, lat: 32.3078, regionGroup: 'Caribbean' },
  { iso3: 'BRB', name: 'Barbados', lon: -59.5432, lat: 13.1939, regionGroup: 'Caribbean' },
  { iso3: 'CUW', name: 'Curaçao', lon: -68.99, lat: 12.1696, regionGroup: 'Caribbean' },
  { iso3: 'CYM', name: 'Cayman Islands', lon: -81.2546, lat: 19.3133, regionGroup: 'Caribbean' },
  { iso3: 'DMA', name: 'Dominica', lon: -61.371, lat: 15.415, regionGroup: 'Caribbean' },
  { iso3: 'GRD', name: 'Grenada', lon: -61.679, lat: 12.1165, regionGroup: 'Caribbean' },
  { iso3: 'KNA', name: 'Saint Kitts and Nevis', lon: -62.783, lat: 17.3578, regionGroup: 'Caribbean' },
  { iso3: 'LCA', name: 'Saint Lucia', lon: -60.9789, lat: 13.9094, regionGroup: 'Caribbean' },
  { iso3: 'VCT', name: 'Saint Vincent and the Grenadines', lon: -61.2872, lat: 12.9843, regionGroup: 'Caribbean' },
  { iso3: 'TTO', name: 'Trinidad and Tobago', lon: -61.2225, lat: 10.6918, regionGroup: 'Caribbean' },

  // Pacific
  { iso3: 'FSM', name: 'Micronesia', lon: 158.161, lat: 6.9248, regionGroup: 'Pacific' },
  { iso3: 'KIR', name: 'Kiribati', lon: 172.9717, lat: 1.4518, regionGroup: 'Pacific' },
  { iso3: 'MHL', name: 'Marshall Islands', lon: 171.1845, lat: 7.1315, regionGroup: 'Pacific' },
  { iso3: 'NRU', name: 'Nauru', lon: 166.9315, lat: -0.5228, regionGroup: 'Pacific' },
  { iso3: 'PLW', name: 'Palau', lon: 134.5825, lat: 7.515, regionGroup: 'Pacific' },
  { iso3: 'TON', name: 'Tonga', lon: -175.1982, lat: -21.179, regionGroup: 'Pacific' },
  { iso3: 'TUV', name: 'Tuvalu', lon: 179.194, lat: -8.5167, regionGroup: 'Pacific' },
  { iso3: 'WSM', name: 'Samoa', lon: -172.1046, lat: -13.759, regionGroup: 'Pacific' },
];

export const MICROSTATE_MAP = new Map<string, MicrostateSpec>(
  MICROSTATES.map((m) => [m.iso3, m]),
);
