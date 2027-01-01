// Run this once in the editor to approve access.
function authorize() {
  ScriptApp.getOAuthToken();
}

function doPost(e) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  const ok = secret && e.postData.contents === secret;
  return ContentService.createTextOutput(ok ? ScriptApp.getOAuthToken() : '');
}
