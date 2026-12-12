package com.shivanitech.jobportal.repository;

import org.bson.Document;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

final class MongoCodec {

    private MongoCodec() {
    }

    static Long toLong(Document doc, String key) {
        if (doc == null) return null;
        Object val = doc.get(key);
        if (val instanceof Number num) {
            return num.longValue();
        }
        if (val instanceof String str && !str.isBlank()) {
            try {
                return Long.parseLong(str.trim());
            } catch (NumberFormatException ignored) {
            }
        }
        return null;
    }

    static int toInt(Document doc, String key, int defaultValue) {
        if (doc == null) return defaultValue;
        Object val = doc.get(key);
        if (val instanceof Number num) {
            return num.intValue();
        }
        if (val instanceof String str && !str.isBlank()) {
            try {
                return Integer.parseInt(str.trim());
            } catch (NumberFormatException ignored) {
            }
        }
        return defaultValue;
    }

    static Boolean toBoolean(Document doc, String key, Boolean defaultValue) {
        if (doc == null || !doc.containsKey(key) || doc.get(key) == null) {
            return defaultValue;
        }
        Object val = doc.get(key);
        if (val instanceof Boolean b) {
            return b;
        }
        if (val instanceof String s) {
            return Boolean.parseBoolean(s);
        }
        return defaultValue;
    }

    static List<String> toStringList(Document doc, String key) {
        if (doc == null) return new ArrayList<>();
        Object val = doc.get(key);
        if (val instanceof List<?> rawList) {
            List<String> list = new ArrayList<>(rawList.size());
            for (Object item : rawList) {
                if (item != null) {
                    list.add(item.toString());
                }
            }
            return list;
        }
        return new ArrayList<>();
    }

    static LocalDateTime toLocalDateTime(Document doc, String key) {
        if (doc == null) return null;
        Object val = doc.get(key);
        if (val == null) return null;
        if (val instanceof LocalDateTime ldt) {
            return ldt;
        }
        if (val instanceof Date date) {
            return LocalDateTime.ofInstant(date.toInstant(), ZoneId.systemDefault());
        }
        String raw = val.toString().trim();
        if (raw.isEmpty()) return null;
        try {
            return LocalDateTime.parse(raw);
        } catch (Exception ignored) {
        }
        try {
            return OffsetDateTime.parse(raw).atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
        } catch (Exception ignored) {
        }
        try {
            return LocalDateTime.ofInstant(Instant.parse(raw), ZoneId.systemDefault());
        } catch (Exception ignored) {
        }
        return null;
    }

    static String formatDateTime(LocalDateTime value) {
        return value != null ? value.toString() : null;
    }
}
