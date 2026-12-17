/*
 * Steam's parts, part 5 of 6 (continues friends.js): its services and messages.
 */
((SE) => {
  const { run, steam } = SE;
  const fnSource = (fn) => (typeof fn === 'function' ? run(() => Function.prototype.toString.call(fn)) || '' : '');

  // arg 'Method Request' ('GetUserCountry CUserAccount_GetUserCountry_Request'): { service, Request }
  // (Request: not every one is exported)
  steam.define('service', {
    note: 'A Steam service and its request class (arg: method and request): client/shared/steam-service.js',
    module: {
      marks: (arg) => [String(arg).split(' ')[1]],
      pick: (src, id, req, arg) => {
        const [method, request] = String(arg).split(' ');
        const ex = steam.exportsOf(req, id);
        const service = ex.find((v) => typeof v?.[method] === 'function');
        const Request = ex.find((v) => typeof v === 'function' && run(() => v.prototype.getClassName?.()) === request);
        return service ? { service, Request } : null;
      },
    },
  });

  // Known by its shape, never by calling Init: Steam's live WebUI connection has an Init too, and
  // calling that one resets it, after which Steam's own calls fail until the UI reloads
  steam.define('protoMessage', {
    note: 'Steam’s protobuf message class (CProtoBufMsg): steam-service.js, client/game-page/player-count.js',
    module: {
      marks: ['InitFromPacket', 'SerializeBody'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) =>
        typeof v?.Init === 'function' &&
        typeof v.InitFromPacket === 'function' &&
        typeof v.prototype?.Body === 'function' &&
        typeof v.prototype.Serialize === 'function' &&
        typeof v.prototype.Hdr === 'function'),
    },
  });

  // fetch(connection, storage, language): id → name
  steam.define('tagNames', {
    note: 'Steam’s Store tag names (GetTagList): client/shared/game-card.js',
    module: {
      marks: ['LocalizedTagNames'],
      pick: (src, id, req) => steam.exportsOf(req, id).find((v) =>
        fnSource(v).includes('fetchQuery') && fnSource(v).includes('GetAnonymousServiceTransport')),
    },
  });
})(window.__se);
