// Nuxt's dev CLI restarts the whole server when a client drops a socket
// (ECONNRESET / ECONNABORTED). That is normal browser traffic, and the
// restart itself drops the next socket, so the server loops. This preload
// runs before the CLI registers its handlers and skips only those codes.
// Real crashes still restart the dev server.

if (!globalThis.__qydhaIgnoreAborted) {
  globalThis.__qydhaIgnoreAborted = true

  const abortedCodes = new Set([
    "ECONNRESET",
    "ECONNABORTED",
    "EPIPE",
    "ERR_STREAM_PREMATURE_CLOSE",
    "ERR_STREAM_DESTROYED",
  ])

  function isAbortedConnection(reason) {
    if (!reason || typeof reason !== "object") return false
    if (abortedCodes.has(reason.code)) return true
    const message = typeof reason.message === "string" ? reason.message : ""
    return message.includes("ECONNRESET") || message.includes("ECONNABORTED")
  }

  const originalOn = process.on
  const originalOnce = process.once
  const originalRemoveListener = process.removeListener
  const guardedEvents = new Set(["unhandledRejection", "uncaughtException"])

  function wrapPermanent(handler) {
    return function onProcessError(reason, promise) {
      if (isAbortedConnection(reason)) return
      return handler.call(this, reason, promise)
    }
  }

  // `once` must not be consumed by a dropped socket, or the next real crash
  // would no longer be reported.
  function wrapOnce(event, handler) {
    function onProcessError(reason, promise) {
      if (isAbortedConnection(reason)) return
      originalRemoveListener.call(process, event, onProcessError)
      return handler.call(this, reason, promise)
    }
    return onProcessError
  }

  process.on = function on(event, handler, ...rest) {
    if (guardedEvents.has(event) && typeof handler === "function") {
      return originalOn.call(process, event, wrapPermanent(handler), ...rest)
    }
    return originalOn.call(process, event, handler, ...rest)
  }

  process.once = function once(event, handler, ...rest) {
    if (guardedEvents.has(event) && typeof handler === "function") {
      return originalOn.call(process, event, wrapOnce(event, handler), ...rest)
    }
    return originalOnce.call(process, event, handler, ...rest)
  }
}
