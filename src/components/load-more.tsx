import { Flex, Spinner } from "@sanity/ui";

import { useInView } from "../hooks/use-in-view";

type LoadMoreProps = {
  loaded: number;
  loading: boolean;
  onLoadMore: () => void;
};

export function LoadMore({ loaded, loading, onLoadMore }: LoadMoreProps) {
  const ref = useInView<HTMLDivElement>(onLoadMore, `${loaded}-${loading}`);

  return (
    <Flex ref={ref} justify="center" padding={4}>
      {loading && <Spinner muted />}
    </Flex>
  );
}
