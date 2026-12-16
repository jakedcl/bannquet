import assert from 'node:assert/strict';
import test from 'node:test';
import { JAKE_OWNER_ID, JOHN_OWNER_ID, TOMVANZ_OWNER_ID } from './constants';
import {
  buildDronePilotMaps,
  resolvePhotoOwnerId,
  type SanityDroneEntry,
} from './owner';

const SITE_DRONES: SanityDroneEntry[] = [
  { model: 'DJI Mini 3', pilot: 'Tom', serial: '687XN8R002051Q' },
  { model: 'DJI Mini 3', pilot: 'John', serial: '687XP3S002076E' },
  { model: 'DJI Mini SE', pilot: 'John', serial: '4AECJ9H0020ZJJ' },
  { model: 'DJI Mavic Air', pilot: 'Jake' },
];

const maps = buildDronePilotMaps(SITE_DRONES);

test('EXIF body serial wins over conflicting flight aircraft serial (Center City)', () => {
  const owner = resolvePhotoOwnerId(
    {
      bodySerialNumber: '53HFN720M6XG8Z',
      cameraModel: 'FC3682',
      flight: { aircraftSerial: '687XP3S002076E', aircraft: 'DJI Mini 3' },
    },
    maps,
  );
  assert.equal(owner, TOMVANZ_OWNER_ID);
});

test('flight aircraft serial maps through siteSettings.drones', () => {
  const owner = resolvePhotoOwnerId(
    {
      bodySerialNumber: null,
      flight: { aircraftSerial: '687XP3S002076E', aircraft: 'DJI Mini 3' },
    },
    maps,
  );
  assert.equal(owner, JOHN_OWNER_ID);
});

test('Mavic Air camera model maps to Jake', () => {
  const owner = resolvePhotoOwnerId(
    { cameraModel: 'FC7203', flight: null },
    maps,
  );
  assert.equal(owner, JAKE_OWNER_ID);
});

test('Mavic Air aircraft string maps to Jake', () => {
  const owner = resolvePhotoOwnerId(
    { cameraModel: null, flight: { aircraft: 'DJI Mavic Air', aircraftSerial: null } },
    maps,
  );
  assert.equal(owner, JAKE_OWNER_ID);
});

test('unattributed iPhone-style photo falls back to Tom', () => {
  const owner = resolvePhotoOwnerId(
    { cameraModel: 'iPhone 15 Pro', bodySerialNumber: null, flight: null },
    maps,
  );
  assert.equal(owner, TOMVANZ_OWNER_ID);
});

test('John body serial from EXIF map', () => {
  const owner = resolvePhotoOwnerId(
    { bodySerialNumber: '53HQNBT0M50CVU', flight: { aircraftSerial: '687XN8R002051Q' } },
    maps,
  );
  assert.equal(owner, JOHN_OWNER_ID);
});