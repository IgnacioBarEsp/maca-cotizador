'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ENTRY_ART_ERROR = 'Arte de entrada no válido.';

const PHOTO_SPEC = {
  file: 'photo.webp',
  size: 539392,
  sha256: '7600da94e99330392a00579b430a49ab75d23c01587f024b4ac6eacfb33c06ed',
};

const FLOWER_SPEC = {
  file: 'flower.svg',
  size: 32007,
  sha256: '67c04962377edb0ca8212d2ceb9e4c057636fb45b36b26d9df409edfa2b68caf',
};

const PHOTO_MARKER = '__MACA_ENTRY_PHOTO_117__';
const FLOWER_MARKER = '__MACA_ENTRY_FLOWER_117__';

const TARGET_MODULE_PATH = path.resolve(
  __dirname,
  '..',
  'src',
  'shell',
  'welcomeMedia117.ts'
);
const TARGET_MODULE_KEY =
  process.platform === 'win32'
    ? TARGET_MODULE_PATH.toLowerCase()
    : TARGET_MODULE_PATH;

const WORKSHOP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

function fail() {
  throw new Error(ENTRY_ART_ERROR);
}

function readVerifiedAsset(directory, spec) {
  const filePath = path.join(directory, spec.file);
  const stat = fs.lstatSync(filePath);

  if (stat.isSymbolicLink() || !stat.isFile()) fail();
  if (stat.size !== spec.size) fail();

  const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
  let fd;

  try {
    fd = fs.openSync(filePath, flags);

    const descriptorStat = fs.fstatSync(fd);
    if (!descriptorStat.isFile() || descriptorStat.size !== spec.size) fail();

    const buffer = fs.readFileSync(fd);
    if (buffer.length !== spec.size) fail();

    const digest = crypto.createHash('sha256').update(buffer).digest('hex');
    if (digest !== spec.sha256) fail();

    return buffer;
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch (_) {}
    }
  }
}

function readEntryArt(env) {
  try {
    const source = env || {};
    const entryArtDir = source.MACA_ENTRY_ART_DIR;

    if (
      entryArtDir === undefined &&
      source.EXPO_PUBLIC_WELCOME_WORKSHOP === undefined
    ) {
      return null;
    }

    if (
      typeof entryArtDir !== 'string' ||
      entryArtDir.length === 0 ||
      !path.isAbsolute(entryArtDir)
    ) {
      fail();
    }

    if (source.APP_VARIANT !== 'aislado') fail();

    const workshopId = source.WORKSHOP_ID;
    if (
      typeof workshopId !== 'string' ||
      !WORKSHOP_ID_PATTERN.test(workshopId)
    ) {
      fail();
    }

    if (
      source.EXPO_PUBLIC_WORKSHOP_ID !== workshopId ||
      source.EXPO_PUBLIC_ENTRY_WORKSHOP !== workshopId ||
      source.EXPO_PUBLIC_WELCOME_WORKSHOP !== workshopId
    ) {
      fail();
    }

    const photoBuffer = readVerifiedAsset(entryArtDir, PHOTO_SPEC);
    const flowerBuffer = readVerifiedAsset(entryArtDir, FLOWER_SPEC);

    return {
      photo: 'data:image/webp;base64,' + photoBuffer.toString('base64'),
      flower: flowerBuffer.toString('utf8'),
    };
  } catch (_) {
    throw new Error(ENTRY_ART_ERROR);
  }
}

function isTargetFilename(filename) {
  if (typeof filename !== 'string' || filename.length === 0) return false;

  let resolved;
  try {
    resolved = path.resolve(filename);
  } catch (_) {
    return false;
  }

  if (process.platform === 'win32') resolved = resolved.toLowerCase();
  return resolved === TARGET_MODULE_KEY;
}

function entryArtPlugin() {
  return {
    name: 'entry-art-117',
    visitor: {
      Program: {
        enter(_programPath, state) {
          state.macaEntryArtReady = false;
          state.macaEntryPhoto = '';
          state.macaEntryFlower = '';

          if (!isTargetFilename(state.filename)) return;

          const art = readEntryArt(process.env);
          if (art !== null) {
            state.macaEntryPhoto = art.photo;
            state.macaEntryFlower = art.flower;
          }

          state.macaEntryArtReady = true;
        },
      },
      StringLiteral(literalPath, state) {
        if (!state.macaEntryArtReady) return;

        const value = literalPath.node.value;
        if (value !== PHOTO_MARKER && value !== FLOWER_MARKER) return;

        literalPath.node.value =
          value === PHOTO_MARKER
            ? state.macaEntryPhoto
            : state.macaEntryFlower;

        delete literalPath.node.extra;
      },
    },
  };
}

module.exports = { readEntryArt, entryArtPlugin };
