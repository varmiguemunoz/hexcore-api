export async function extractFiles(request) {
  if (typeof request.parts === 'function') {
    const files = [];
    for await (const part of request.parts()) {
      if (part?.type === 'file' && part?.file) files.push(part);
    }
    return files;
  }

  if (typeof request.files === 'function') {
    const files = [];
    for await (const part of request.files()) {
      if (part?.file) files.push(part);
    }
    return files;
  }

  if (Array.isArray(request.files)) return request.files;

  if (typeof request.file === 'function') {
    const single = await request.file();
    return single?.file ? [single] : [];
  }

  return [];
}

function normalizeMultipartFields(fields = {}) {
  return Object.entries(fields).reduce((acc, [key, value]) => {
    if (value == null) {
      acc[key] = null;
      return acc;
    }

    if (typeof value === 'object' && 'value' in value) {
      acc[key] = value.value;
      return acc;
    }

    acc[key] = value;
    return acc;
  }, {});
}

export async function extractSingleMultipartUpload(request) {
  if (typeof request.file !== 'function') {
    return { file: null, fields: {} };
  }

  const file = await request.file();

  if (!file?.file) {
    return { file: null, fields: {} };
  }

  return {
    file,
    fields: normalizeMultipartFields(file.fields)
  };
}
