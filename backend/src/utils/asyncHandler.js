function asyncHandler(requestHandler) {
  return (req, res, next) => {
    return Promise.resolve()
      .then(() => requestHandler(req, res, next))
      .catch(next);
  };
}

export { asyncHandler };