/* eslint-disable react-native/no-inline-styles */
import SwiperCard, { SwiperCardItem, SwiperCardRef } from '@/components/SwiperCard';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const SwiperPan = () => {
    const swiperRef = React.createRef<SwiperCardRef>();
    return (
        <View style={{ flex: 1 }}>
            <SwiperCard
                style={styles.content}
                verticalSwipe={true}
                cardContainerStyle={{justifyContent: 'center', bottom: 0}}
                renderNoMoreCards={() => <Text style={{ fontWeight: '700', fontSize: 18, color: 'gray' }}>No more cards :(</Text>}
                ref={swiperRef}
                onSwiped={() => console.log('onSwiped')}
                onSwipedLeft={() => console.log('onSwipedLeft')}
            >
                {
                    ['A', 'B', 'C', 'D', 'E'].map((item, index) => {
                        return (
                            <SwiperCardItem
                                key={index}
                                style={[styles.card, index % 2 === 0 ? styles.card1 : styles.card2]}
                                onSwipedLeft={() => {
                                    console.log('onSwipedLeft:', item);
                                }}
                            >
                                <Text style={styles.label}>{item}</Text>
                            </SwiperCardItem>
                        );
                    })
                }
            </SwiperCard>

            <View style={styles.footer}>
                <View style={styles.buttonContainer}>
                    <TouchableOpacity style={[styles.button, styles.red]} onPress={() => {
                        swiperRef.current?.swipeLeft();
                    }}>
                        <Text style={{ color: 'red' }}>不喜欢</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.button, styles.orange]} onPress={() => {
                        swiperRef.current?.goBackFromLeft();
                    }}>
                        <Text style={{ color: 'orange' }}>撤回</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.button, styles.green]} onPress={() => {
                        swiperRef.current?.swipeRight();
                    }}>
                        <Text style={{ color: 'green' }}>喜欢</Text>
                    </TouchableOpacity>
                </View>

            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: '#f2f2f2',
    },
    content: {
        flex: 5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    card: {
        width: 320,
        height: 470,
        backgroundColor: '#FE474C',
        borderRadius: 5,
        shadowColor: 'rgba(0,0,0,0.5)',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.5,
    },
    card1: {
        backgroundColor: '#FE474C',
    },
    card2: {
        backgroundColor: '#FEB12C',
    },
    label: {
        lineHeight: 400,
        textAlign: 'center',
        fontSize: 55,
        fontFamily: 'System',
        color: '#ffffff',
        backgroundColor: 'transparent',
    },
    footer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 50,
    },
    buttonContainer: {
        width: 220,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    button: {
        shadowColor: 'rgba(0,0,0,0.3)',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.5,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 0,
    },
    orange: {
        width: 55,
        height: 55,
        borderWidth: 6,
        borderColor: 'rgb(246,190,66)',
        borderRadius: 55,
        marginTop: -15,
    },
    green: {
        width: 75,
        height: 75,
        backgroundColor: '#fff',
        borderRadius: 75,
        borderWidth: 6,
        borderColor: '#01df8a',
    },
    red: {
        width: 75,
        height: 75,
        backgroundColor: '#fff',
        borderRadius: 75,
        borderWidth: 6,
        borderColor: '#fd267d',
    },
});

export default SwiperPan;
