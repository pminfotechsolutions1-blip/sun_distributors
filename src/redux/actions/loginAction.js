import * as types from "./actionTypes";
import { loginApi } from "../../redux/apis/loginApi";

// Start Action
export const loginStart = () => ({
  type: types.LOGIN_START,
});

// Success Action
export const loginSuccess = (data) => ({
  type: types.LOGIN_SUCCESS,
  payload: data,
});

// Error Action
export const loginError = (error) => ({
  type: types.LOGIN_ERROR,
  payload: error,
});

// Logout Action
export const logoutUser = () => ({
  type: types.LOGOUT_USER,
});

// MAIN LOGIN (ROLE BASED)
export const loginInitiate = (credentials, navigate) => {
  return function (dispatch) {
    dispatch(loginStart());

    loginApi(credentials)
      .then((res) => {
        const userData = res?.data;
        if (!userData || !userData.token) {
          const msg = userData?.msg || userData?.message || "Invalid credentials";
          dispatch(loginError(msg));
          return;
        }

        const token = userData.token;
        const user = userData.user;
        const role = String(user?.role || "").toUpperCase();

        if (token) localStorage.setItem("token", token);
        if (user) localStorage.setItem("user", JSON.stringify(user));

        dispatch(loginSuccess(userData));

        if (role === "ADMIN" || role === "STAFF") {
          navigate("/admin/dashboard", { replace: true });
        } else {
          navigate("/dashboard");
        }
      })
      .catch((error) => {
        const msg =
          error?.response?.data?.msg ||
          error?.response?.data?.message ||
          error?.message ||
          "Login failed. Please check your credentials.";
        dispatch(loginError(msg));
      });
  };
};

export default {
  loginInitiate,
  logoutUser,
};