// Date formatting, kept separate from the UI so it can be tested with a fake clock.
(function (root) {
  function formatToday(now) {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    }).format(now);
  }
  if (typeof module !== "undefined") module.exports = { formatToday };
  else root.formatToday = formatToday;
})(this);
