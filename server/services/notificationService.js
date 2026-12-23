const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 250;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Lightweight non-blocking booking confirmation logger with retry.
 * Simulates handing off confirmation emails/notifications to a background task
 * without delaying or failing the booking API response.
 */
function enqueueBookingConfirmation(bookingSummary, options = {}) {
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const delayMs = options.delayMs ?? RETRY_DELAY_MS;

  const run = async () => {
    for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
      try {
        console.log(
          `[NOTIFICATION] Confirmation queued (attempt ${attempt}/${maxRetries}): ` +
            `booking=${bookingSummary.id} room="${bookingSummary.roomName}" ` +
            `date=${bookingSummary.date} hour=${bookingSummary.hour}:00 IST ` +
            `title="${bookingSummary.title}" recipient=${bookingSummary.userEmail}`
        );
        return;
      } catch (err) {
        if (attempt === maxRetries) {
          console.error(
            `[NOTIFICATION] Failed after ${maxRetries} attempts for booking=${bookingSummary.id}:`,
            err.message
          );
          return;
        }
        await sleep(delayMs * attempt);
      }
    }
  };

  setImmediate(() => {
    run().catch(() => {
      // Never propagate background notification errors.
    });
  });
}

module.exports = { enqueueBookingConfirmation };
