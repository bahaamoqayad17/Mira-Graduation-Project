export type ActionSuccess<T> = {
  success: true;
  data: T;
};

export type ActionFailure = {
  error: string;
};

export type ActionResult<T> = ActionSuccess<T> | ActionFailure;
