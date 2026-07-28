export type ActionSuccess<T> = {
  success: true;
  data: T;
  error?: undefined;
};

export type ActionFailure = {
  success?: false;
  error: string;
  data?: undefined;
};

export type ActionResult<T> = ActionSuccess<T> | ActionFailure;
