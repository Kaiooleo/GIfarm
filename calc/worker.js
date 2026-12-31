/* Um gcsim por trabalhador: recebe o módulo compilado e depois as tarefas. */
importScripts("wasm_exec.js");
let on;
self.onmessage = async ({ data }) => {
  if (data.module) {
    const go = new Go();
    on = WebAssembly.instantiate(data.module, go.importObject).then((i) => {
      go.run(i);
    });
    return;
  }
  try {
    await on;
    self.postMessage(JSON.parse(self.gcsim(JSON.stringify(data.job))));
  } catch (e) {
    self.postMessage({ id: data.job.id, err: String(e) });
  }
};
