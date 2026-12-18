/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-native/no-inline-styles */
import React, {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    Animated,
    Dimensions,
    PanResponder,
    StyleProp,
    StyleSheet,
    Text,
    View,
    ViewStyle,
} from 'react-native';

type SwipeDirection = 'left' | 'right' | 'top' | 'bottom';
type CardKey = 'cardA' | 'cardB';

export interface SwiperCardItemProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    onSwipedLeft?: () => void;
    onSwipedRight?: () => void;
    onSwipedTop?: () => void;
    onSwipedBottom?: () => void;
}

export const SwiperCardItem: React.FC<SwiperCardItemProps> = ({ style, children }) => {
    return (
        <View style={style}>
            {children}
        </View>
    );
};

export interface SwiperCardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    cardContainerStyle?: StyleProp<ViewStyle>;
    secondCardZoom?: number;
    loop?: boolean;
    initialIndex?: number;
    renderNoMoreCards?: () => React.ReactNode;
    onSwipeStart?: () => void;
    onSwipeEnd?: () => void;
    onSwiped?: (index: number) => void;
    onSwipedLeft?: (index: number) => void;
    onSwipedRight?: (index: number) => void;
    onSwipedTop?: (index: number) => void;
    onSwipedBottom?: (index: number) => void;
    onSwipedAll?: () => void | Promise<void>;
    onSwipe?: (x: number, y: number) => void;
    disableBottomSwipe?: boolean;
    disableLeftSwipe?: boolean;
    disableRightSwipe?: boolean;
    disableTopSwipe?: boolean;
    verticalSwipe?: boolean;
    verticalThreshold?: number;
    horizontalSwipe?: boolean;
    horizontalThreshold?: number;
    outputRotationRange?: [string, string, string];
    duration?: number;
    useNativeDriver?: boolean;
}

export interface SwiperCardRef {
    swipeTop: (duration?: number) => void;
    swipeBottom: (duration?: number) => void;
    swipeLeft: (duration?: number) => void;
    swipeRight: (duration?: number) => void;
    goBackFromTop: () => void;
    goBackFromBottom: () => void;
    goBackFromLeft: () => void;
    goBackFromRight: () => void;
}

interface PendingBackAnimation {
    offset: { x: number; y: number };
    distance: number;
}

interface DeckState {
    cardA: React.ReactNode | null;
    cardB: React.ReactNode | null;
    topCard: CardKey;
    nextIndex: number;
    cards: React.ReactNode[];
}

const getWindowSize = () => {
    const { width, height } = Dimensions.get('window');
    return { width, height };
};

const modulo = (value: number, length: number) =>
    length > 0 ? ((value % length) + length) % length : 0;

const toArray = (children: React.ReactNode): React.ReactNode[] =>
    React.Children.toArray(children);

const defaultProps: Required<
    Pick<SwiperCardProps,
        | 'secondCardZoom'
        | 'loop'
        | 'initialIndex'
        | 'renderNoMoreCards'
        | 'onSwipeStart'
        | 'onSwipeEnd'
        | 'onSwiped'
        | 'onSwipedLeft'
        | 'onSwipedRight'
        | 'onSwipedTop'
        | 'onSwipedBottom'
        | 'onSwipedAll'
        | 'onSwipe'
        | 'disableBottomSwipe'
        | 'disableLeftSwipe'
        | 'disableRightSwipe'
        | 'disableTopSwipe'
        | 'verticalSwipe'
        | 'horizontalSwipe'
        | 'duration'
        | 'useNativeDriver'
    >
> & Pick<SwiperCardProps, 'outputRotationRange'> = {
    secondCardZoom: 0.95,
    loop: false,
    initialIndex: 0,
    renderNoMoreCards: () => <Text>No More Cards</Text>,
    onSwipeStart: () => undefined,
    onSwipeEnd: () => undefined,
    onSwiped: () => undefined,
    onSwipedLeft: () => undefined,
    onSwipedRight: () => undefined,
    onSwipedTop: () => undefined,
    onSwipedBottom: () => undefined,
    onSwipedAll: () => undefined,
    onSwipe: () => undefined,
    disableBottomSwipe: false,
    disableLeftSwipe: false,
    disableRightSwipe: false,
    disableTopSwipe: false,
    verticalSwipe: true,
    horizontalSwipe: true,
    outputRotationRange: ['-15deg', '0deg', '15deg'],
    duration: 300,
    useNativeDriver: false,
};

const SwiperCard = forwardRef<SwiperCardRef, SwiperCardProps>((props, ref) => {
    const p = { ...defaultProps, ...props };
    const { width, height } = getWindowSize();
    const cardsFromProps = useMemo(() => toArray(props.children), [props.children]);

    const drag = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
    const dragDistance = useRef(new Animated.Value(0)).current;
    const touchStart = useRef(0);
    const mounted = useRef(true);
    const animating = useRef(false);
    // goBack 先更新卡片栈，等新顶层卡片完成 commit 后再启动入场动画。
    const pendingBackRef = useRef<PendingBackAnimation | null>(null);

    const [deck, setDeck] = useState<DeckState>(() => {
        const cards = toArray(props.children);
        const first = cards.length
            ? Math.min(Math.max(p.initialIndex, 0), cards.length - 1)
            : 0;
        const second = p.loop ? modulo(first + 1, cards.length) : first + 1;
        return {
            cards,
            cardA: cards[first] ?? null,
            cardB: cards[second] ?? null,
            topCard: 'cardA',
            nextIndex: second + 1,
        };
    });

    // PanResponder is created once. Reading the latest props/deck through refs
    // prevents stale closures while keeping gesture handlers stable on RN 0.72+.
    const propsRef = useRef(p);
    const deckRef = useRef(deck);
    propsRef.current = p;
    deckRef.current = deck;

    const resetCard = useCallback(() => {
        const current = propsRef.current;
        drag.stopAnimation();
        dragDistance.stopAnimation();
        Animated.parallel([
            Animated.timing(dragDistance, {
                toValue: 0,
                duration: current.duration,
                useNativeDriver: current.useNativeDriver,
            }),
            Animated.spring(drag, {
                toValue: { x: 0, y: 0 },
                useNativeDriver: current.useNativeDriver,
            }),
        ]).start();
    }, [drag, dragDistance]);

    const finishSwipe = useCallback(
        (direction: SwipeDirection, x: number, y: number, duration?: number) => {
            const currentProps = propsRef.current;
            const currentDeck = deckRef.current;
            const { cards, nextIndex, topCard } = currentDeck;

            if (!cards.length || animating.current) {
                return;
            }

            const nextCardIndex = currentProps.loop
                ? modulo(nextIndex, cards.length)
                : nextIndex;
            const swipedIndex = currentProps.loop
                ? modulo(nextCardIndex - 2, cards.length)
                : nextCardIndex - 2;

            if (swipedIndex === cards.length - 1) {
                currentProps.onSwipedAll();
            }

            if (nextIndex - 2 >= cards.length && !currentProps.loop) {
                resetCard();
                return;
            }

            animating.current = true;
            const animationDuration = duration ?? currentProps.duration;

            drag.stopAnimation();
            dragDistance.stopAnimation();

            Animated.parallel([
                Animated.timing(dragDistance, {
                    toValue: 220,
                    duration: animationDuration,
                    useNativeDriver: currentProps.useNativeDriver,
                }),
                Animated.timing(drag, {
                    toValue: {
                        x: currentProps.horizontalSwipe ? x : 0,
                        y: currentProps.verticalSwipe ? y : 0,
                    },
                    duration: animationDuration,
                    useNativeDriver: currentProps.useNativeDriver,
                }),
            ]).start(({ finished }) => {
                animating.current = false;
                if (!finished || !mounted.current) {
                    return;
                }

                const newTopCard: CardKey =
                    topCard === 'cardA' ? 'cardB' : 'cardA';
                const nextCard = cards[nextCardIndex] ?? null;

                drag.setValue({ x: 0, y: 0 });
                dragDistance.setValue(0);

                const nextDeck: DeckState = {
                    ...currentDeck,
                    topCard: newTopCard,
                    nextIndex: nextCardIndex + 1,
                    ...(newTopCard === 'cardA'
                        ? { cardB: nextCard }
                        : { cardA: nextCard }),
                };
                deckRef.current = nextDeck;
                setDeck(nextDeck);

                currentProps.onSwiped(swipedIndex);
                const callbackByDirection = {
                    left: currentProps.onSwipedLeft,
                    right: currentProps.onSwipedRight,
                    top: currentProps.onSwipedTop,
                    bottom: currentProps.onSwipedBottom,
                };
                callbackByDirection[direction](swipedIndex);

                const swipedCard = cards[swipedIndex] as
                    | React.ReactElement<SwiperCardItemProps>
                    | undefined;
                const cardCallback = swipedCard?.props?.[
                    direction === 'left'
                        ? 'onSwipedLeft'
                        : direction === 'right'
                            ? 'onSwipedRight'
                            : direction === 'top'
                                ? 'onSwipedTop'
                                : 'onSwipedBottom'
                ];
                cardCallback?.();
            });
        },
        [drag, dragDistance, resetCard],
    );

    const goBack = useCallback((direction: SwipeDirection) => {
        const currentProps = propsRef.current;
        const currentDeck = deckRef.current;
        const { cards, nextIndex, topCard } = currentDeck;

        if (!cards.length || animating.current) {
            return;
        }

        // nextIndex 指向下一张待显示卡片，因此上一张已滑走的卡片为 nextIndex - 3。
        if (nextIndex - 3 < 0 && !currentProps.loop) {
            return;
        }

        const previousIndex = modulo(nextIndex - 3, cards.length);
        const newTopCard: CardKey = topCard === 'cardA' ? 'cardB' : 'cardA';

        const nextDeck: DeckState = {
            ...currentDeck,
            topCard: newTopCard,
            nextIndex: nextIndex - 1,
            ...(topCard === 'cardA'
                ? { cardB: cards[previousIndex] ?? null }
                : { cardA: cards[previousIndex] ?? null }),
        };

        const offset =
            direction === 'left'
                ? { x: -width, y: 0 }
                : direction === 'right'
                    ? { x: width, y: 0 }
                    : direction === 'top'
                        ? { x: 0, y: -height }
                        : { x: 0, y: height };

        pendingBackRef.current = {
            offset,
            distance: direction === 'left' || direction === 'right' ? width : height,
        };

        // 中断可能尚未结束的手势/动画，避免旧动画覆盖回退动画。
        drag.stopAnimation();
        dragDistance.stopAnimation();
        animating.current = true;

        deckRef.current = nextDeck;
        setDeck(nextDeck);
    }, [drag, dragDistance, height, width]);

    // useLayoutEffect 在新顶层卡片提交后、绘制前执行，确保 offset 应用到正确的卡片。
    useLayoutEffect(() => {
        const pending = pendingBackRef.current;
        if (!pending) {
            return;
        }

        pendingBackRef.current = null;
        const currentProps = propsRef.current;
        const animationDuration = currentProps.duration;

        drag.stopAnimation();
        dragDistance.stopAnimation();
        drag.setValue(pending.offset);
        dragDistance.setValue(pending.distance);

        Animated.parallel([
            Animated.timing(drag, {
                toValue: { x: 0, y: 0 },
                duration: animationDuration,
                useNativeDriver: currentProps.useNativeDriver,
            }),
            Animated.timing(dragDistance, {
                toValue: 0,
                duration: animationDuration,
                useNativeDriver: currentProps.useNativeDriver,
            }),
        ]).start(({ finished }) => {
            if (mounted.current && finished) {
                animating.current = false;
            } else if (mounted.current) {
                animating.current = false;
            }
        });
    }, [deck.topCard, deck.nextIndex, drag, dragDistance]);

    useImperativeHandle(
        ref,
        () => ({
            swipeTop: (d) => finishSwipe('top', 0, -height, d),
            swipeBottom: (d) => finishSwipe('bottom', 0, height, d),
            swipeLeft: (d) => finishSwipe('left', -width * 1.5, 0, d),
            swipeRight: (d) => finishSwipe('right', width * 1.5, 0, d),
            goBackFromTop: () => goBack('top'),
            goBackFromBottom: () => goBack('bottom'),
            goBackFromLeft: () => goBack('left'),
            goBackFromRight: () => goBack('right'),
        }),
        [finishSwipe, goBack, height, width],
    );

    useEffect(() => {
        const cards = cardsFromProps;
        const current = deckRef.current;
        if (!cards.length) {
            const emptyDeck: DeckState = {
                cards,
                cardA: null,
                cardB: null,
                topCard: 'cardA',
                nextIndex: 0,
            };
            deckRef.current = emptyDeck;
            setDeck(emptyDeck);
            return;
        }

        // Preserve the current deck position when children are replaced or updated.
        const firstVisibleIndex = Math.max(0, current.nextIndex - 2);
        const first = p.loop
            ? modulo(firstVisibleIndex, cards.length)
            : Math.min(firstVisibleIndex, cards.length - 1);
        const second = p.loop ? modulo(first + 1, cards.length) : first + 1;
        const updated: DeckState = {
            cards,
            cardA: current.topCard === 'cardA'
                ? cards[first] ?? null
                : cards[second] ?? null,
            cardB: current.topCard === 'cardB'
                ? cards[first] ?? null
                : cards[second] ?? null,
            topCard: current.topCard,
            nextIndex: second + 1,
        };
        deckRef.current = updated;
        setDeck(updated);
        drag.setValue({ x: 0, y: 0 });
        dragDistance.setValue(0);
        // Children are intentionally the trigger; callbacks/props are read from refs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cardsFromProps]);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            drag.stopAnimation();
            dragDistance.stopAnimation();
        };
    }, [drag, dragDistance]);

    const panResponder = useRef<ReturnType<typeof PanResponder.create> | null>(
        null,
    );

    if (panResponder.current === null) {
        const shouldSetPanResponder = (_: unknown, gesture: { dx: number; dy: number }) => {
            const current = propsRef.current;
            const isVertical = Math.abs(gesture.dy) > Math.abs(gesture.dx);
            if (!current.verticalSwipe && isVertical) { return false; }
            return Math.hypot(gesture.dx, gesture.dy) > 10;
        };

        panResponder.current = PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onStartShouldSetPanResponderCapture: () => false,
            onMoveShouldSetPanResponder: shouldSetPanResponder,
            onMoveShouldSetPanResponderCapture: shouldSetPanResponder,
            onPanResponderGrant: () => {
                propsRef.current.onSwipeStart();
                touchStart.current = Date.now();
            },
            onPanResponderMove: (_, gesture) => {
                const current = propsRef.current;
                current.onSwipe(gesture.moveX - gesture.x0, gesture.moveY - gesture.y0);
                const x = current.horizontalSwipe ? gesture.dx : 0;
                const y = current.verticalSwipe ? gesture.dy : 0;
                dragDistance.setValue(Math.hypot(x, y));
                drag.setValue({ x, y });
            },
            onPanResponderTerminationRequest: () => true,
            onPanResponderRelease: (_, gesture) => {
                const current = propsRef.current;
                current.onSwipeEnd();
                const swipeDuration = Date.now() - touchStart.current;
                const horizontal =
                    (Math.abs(gesture.dx) > (current.horizontalThreshold ?? width / 2) ||
                        (Math.abs(gesture.dx) >
                            (current.horizontalThreshold ?? width / 2) * 0.6 &&
                            swipeDuration < 150)) &&
                    current.horizontalSwipe;
                const verticalThreshold =
                    current.verticalThreshold ?? height / 4;
                const vertical =
                    (Math.abs(gesture.dy) > verticalThreshold ||
                        (Math.abs(gesture.dy) > verticalThreshold * 0.8 &&
                            swipeDuration < 150)) &&
                    current.verticalSwipe;

                if (horizontal) {
                    const direction = gesture.dx < 0 ? 'left' : 'right';
                    const disabled =
                        direction === 'left'
                            ? current.disableLeftSwipe
                            : current.disableRightSwipe;
                    if (disabled) {
                        resetCard();
                    } else {
                        finishSwipe(
                            direction,
                            gesture.dx < 0 ? width * -1.5 : width * 1.5,
                            gesture.dy,
                            current.duration,
                        );
                    }
                } else if (vertical) {
                    const direction = gesture.dy < 0 ? 'top' : 'bottom';
                    const disabled =
                        direction === 'top'
                            ? current.disableTopSwipe
                            : current.disableBottomSwipe;
                    if (disabled) {
                        resetCard();
                    } else {
                        finishSwipe(
                            direction,
                            gesture.dx,
                            gesture.dy < 0 ? -height : height,
                            current.duration,
                        );
                    }
                } else {
                    resetCard();
                }
            },
            onPanResponderTerminate: () => resetCard(),
            onShouldBlockNativeResponder: () => true,
        });
    }

    const scale = dragDistance.interpolate({
        inputRange: [0, 10, 220],
        outputRange: [p.secondCardZoom, p.secondCardZoom, 1],
        extrapolate: 'clamp',
    });
    const rotate = drag.x.interpolate({
        inputRange: [-width * 1.5, 0, width * 1.5],
        outputRange: p.outputRotationRange as string[],
        extrapolate: 'clamp',
    });

    const renderCard = (key: CardKey, card: React.ReactNode) => {
        const isTop = deck.topCard === key;
        return (
            <Animated.View
                key={key}
                pointerEvents={isTop ? 'auto' : 'none'}
                style={[
                    styles.card,
                    { zIndex: isTop ? 3 : 2 },
                    {
                        transform: [
                            { rotate: isTop ? rotate : '0deg' },
                            { translateX: isTop ? drag.x : 0 },
                            { translateY: isTop ? drag.y : 0 },
                            { scale: isTop ? 1 : scale },
                        ],
                    },
                    props.cardContainerStyle,
                ]}
            >
                {card}
            </Animated.View>
        );
    };

    return (
        <View
            {...panResponder.current.panHandlers}
            style={[styles.container, props.style]}
        >
            {p.renderNoMoreCards()}
            {renderCard('cardB', deck.cardB)}
            {renderCard('cardA', deck.cardA)}
        </View>
    );
});

SwiperCard.displayName = 'SwiperCard';

const styles = StyleSheet.create({
    container: {
        position: 'relative',
    },
    card: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
});

export default SwiperCard;
