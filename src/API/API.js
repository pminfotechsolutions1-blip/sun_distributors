import axios from "axios";
import { STATUS_CODE, BASE_URL } from "./Constants";
import { toast } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';

// Request Methods
const METHOD = {
  GET: "get",
  POST: "post",
  PUT: "put",
  DELETE: "delete",
};

/*
* API controller for handling requests
*/
class API {
  isLoggedIn = false;
  userData = {};
  userToken = null;

  constructor() {
    this.baseURL = BASE_URL;
  }

  get(url, data) {
    return new Promise((resolve, reject) => {
      this.api(METHOD.GET, url, data)
        .then((response) => {
          resolve(response);
        })
        .catch((error) => {
          reject(error);
        });
    });
  }

  post(url, data) {
    return new Promise((resolve, reject) => {
      this.api(METHOD.POST, url, data)
        .then((response) => {
          resolve(response);
        })
        .catch((error) => {
          reject(error);
        });
    });
  }

  put(url, data) {
    return new Promise((resolve, reject) => {
      this.api(METHOD.PUT, url, data)
        .then((response) => {
          resolve(response);
        })
        .catch((error) => {
          reject(error);
        });
    });
  }

  delete(url, data) {
    return new Promise((resolve, reject) => {
      this.api(METHOD.DELETE, url, data)
        .then((response) => {
          resolve(response);
        })
        .catch((error) => {
          reject(error);
        });
    });
  }

  // Main function with axios request
  api(method, url, data) {
    console.log('method, url, data', method, url, data);
    return new Promise((resolve, reject) => {
      let axiosConfig = {};
      axiosConfig.method = method;
      axiosConfig.url = this.baseURL + url;
      axiosConfig.headers = this.setHeaders(data);

      if (data) {
        axiosConfig.data = data;
      }

      axios(axiosConfig)
        .then((response) => {
          if (
            response &&
            response.status === STATUS_CODE.INTERNAL_SERVER_ERROR
          ) {
            toast.error("Something went wrong!!");
            reject(response);
          } else {
            resolve(response);
            if (response) {
              const successMessage = response.data?.messages;
              if (successMessage) {
                toast.success(successMessage);
              }
            }
          }
        })
        .catch((error) => {
          console.log("ERROR", error);
          const errData = error?.response?.data;

          if (errData?.email && Array.isArray(errData.email) && errData.email.length > 0) {
            toast.error(`Email ${errData.email[0]}`);
          } else if (errData?.phone_number && Array.isArray(errData.phone_number) && errData.phone_number.length > 0) {
            toast.error(`Mobile Number ${errData.phone_number[0]}`);
          } else if (errData?.msg) {
            toast.error(errData.msg);
          } else if (errData?.message) {
            toast.error(errData.message);
          } else {
            toast.error(error?.message || "An error occurred");
          }

          reject(error);
        });
    });
  }

  // Set the header for request
  setHeaders(data) {
    let headers = {};
    headers["accept-language"] = "en";
    headers["Content-Type"] = "application/json";
    headers["Accept"] = "application/json";
    const token = localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (data) {
      if (data.isMultipart) {
        headers["Content-Type"] = "multipart/form-data";
      }
      if (data.headers) {
        for (var key in data.headers) {
          if (data.headers.hasOwnProperty(key)) {
            headers[key] = data.headers[key];
          }
        }
      }
    }
    return headers;
  }
}

export default API;