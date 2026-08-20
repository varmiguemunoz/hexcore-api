export class GetUploadJobStatusQuery {
  constructor({ s3UploadQueue }) {
    this._queue = s3UploadQueue.getQueue();
  }

  async execute({ jobId }) {
    const job = await this._queue.getJob(jobId);

    if (!job) {
      return { jobId, status: 'not_found' };
    }

    const state = await job.getState();
    const result = { jobId, status: state };

    if (state === 'completed') {
      result.file = job.returnvalue;
    }

    if (state === 'failed') {
      result.failedReason = job.failedReason;
    }

    return result;
  }
}
