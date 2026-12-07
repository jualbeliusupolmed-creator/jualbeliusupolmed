import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { resolveImageUrl } from "@/lib/api";
import { SavedProductItem, getCart, removeFromCart } from "@/lib/storage";
import { THEME, formatRupiah } from "@/theme";

export default function KeranjangScreen() {
  const router = useRouter();
  const [items, setItems] = useState<SavedProductItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      getCart().then(setItems);
    }, [])
  );

  const handleRemove = async (id: string) => {
    const next = await removeFromCart(id);
    setItems(next);
  };

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Image
            source={require("../assets/img_empty_state_campus.jpg")}
            style={styles.emptyImg}
            contentFit="cover"
          />
          <Text style={styles.emptyText}>Keranjang belanja masih kosong.</Text>
        </View>
      }
      renderItem={({ item }) => {
        const img = resolveImageUrl(item.image_url);
        return (
          <Pressable
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: "/produk/[slug]",
                params: { slug: item.listing_code || item.id, payload: JSON.stringify(item) },
              })
            }
          >
            {img ? (
              <Image source={{ uri: img }} style={styles.thumb} contentFit="cover" />
            ) : (
              <View style={[styles.thumb, styles.placeholder]}>
                <Ionicons name="image-outline" size={20} color={THEME.textMuted} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.price}>
                {formatRupiah(item.price)} · Qty {item.qty || 1}
              </Text>
            </View>
            <Pressable onPress={() => handleRemove(item.id)}>
              <Ionicons name="trash-outline" size={20} color={THEME.rose600} />
            </Pressable>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: THEME.bgCanvas },
  content: { padding: 12, gap: 10, flexGrow: 1 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: THEME.bgSurface1,
    borderRadius: THEME.radius.card,
    borderWidth: 1,
    borderColor: THEME.borderHairline,
    padding: 10,
  },
  thumb: { width: 64, height: 64, borderRadius: THEME.radius.md, backgroundColor: THEME.bgSurface2 },
  placeholder: { alignItems: "center", justifyContent: "center" },
  title: { fontSize: 14, fontWeight: "600", color: THEME.textInk },
  price: { fontSize: 14, fontWeight: "800", color: THEME.emerald, marginTop: 4 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  emptyImg: { width: 132, height: 132, borderRadius: 18 },
  emptyText: { color: THEME.textSubtle, fontSize: 13 },
});
