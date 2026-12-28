/*  The Server configuration: the Room server URL the Online adapter
    connects to -- the dev default, overridable by the `?server=` URL
    parameter ([[FV.online-adapter]]).  */

const DEFAULT_SERVER_URL = "https://dame.jemo-prog.workers.dev";

/*  The Room server URL: the `?server=` parameter wins, else the default.  */
export function serverUrl(search = window.location.search) {
   return new URLSearchParams(search).get("server") || DEFAULT_SERVER_URL;
}
