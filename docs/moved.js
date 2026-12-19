// The old address of the form. Same rule as the form itself: a topic the form offers goes along, an old topic name from the
// explicit list becomes its new topic, anything else and every other parameter of the address is dropped.
{
  const { to, topics, old } = document.currentScript.dataset;
  const given = new URLSearchParams(location.search).get('topic');
  const renamed = new Map(old.split(' ').filter(Boolean).map(p => p.split('=')));
  const topic = renamed.get(given) ?? given;
  location.replace(topics.split(' ').includes(topic) ? `${to}?topic=${topic}` : to);
}
