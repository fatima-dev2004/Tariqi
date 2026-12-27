package ma.tariqi.common.util;

import java.time.Duration;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/** Cache mémoire minimaliste à durée de vie, pour limiter les appels aux API externes. */
public class TtlCache<K, V> {

    private record Entry<V>(V value, long expiresAt) {
    }

    private final Map<K, Entry<V>> map = new ConcurrentHashMap<>();
    private final long ttlMillis;
    private final int maxSize;

    public TtlCache(Duration ttl, int maxSize) {
        this.ttlMillis = ttl.toMillis();
        this.maxSize = maxSize;
    }

    public V get(K key, Supplier<V> loader) {
        long now = System.currentTimeMillis();
        Entry<V> e = map.get(key);
        if (e != null && e.expiresAt() > now) {
            return e.value();
        }
        V value = loader.get();
        if (value != null) {
            if (map.size() >= maxSize) {
                evict(now);
            }
            map.put(key, new Entry<>(value, now + ttlMillis));
        }
        return value;
    }

    private void evict(long now) {
        map.entrySet().removeIf(en -> en.getValue().expiresAt() <= now);
        Iterator<K> it = map.keySet().iterator();
        while (map.size() >= maxSize && it.hasNext()) {
            it.next();
            it.remove();
        }
    }
}
