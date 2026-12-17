//
//  SceneDelegate.m
//  Scence
//
//  Created by ZZJ on 2026/12/17.
//

#import "SceneDelegate.h"
#import "AppDelegate.h"

#import <React/RCTLinkingManager.h>

@interface SceneDelegate ()

@end

@implementation SceneDelegate


- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)connectionOptions {
    NSLog(@"========== SceneDelegate willConnectToSession ==========");
    // Use this method to optionally configure and attach the UIWindow `window` to the provided UIWindowScene `scene`.
    // If using a storyboard, the `window` property will automatically be initialized and attached to the scene.
    // This delegate does not imply the connecting scene or session are new (see `application:configurationForConnectingSceneSession` instead).
  
    if (![scene isKindOfClass:[UIWindowScene class]]) {
        return;
    }

    AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;

    // 确保 AppDelegate 已完成 RN 初始化
    RCTRootViewFactory *rootViewFactory = appDelegate.rootViewFactory;

    if (rootViewFactory == nil) {
        NSLog(@"[Scene] ERROR: rootViewFactory is nil");
        return;
    }

    UIWindowScene *windowScene = (UIWindowScene *)scene;
    self.window = [[UIWindow alloc] initWithWindowScene:windowScene];
    NSDictionary *launchOptions =  [self buildLaunchOptions:connectionOptions appDelegate:appDelegate];
    UIView *rootView = [rootViewFactory viewWithModuleName:appDelegate.moduleName
                            initialProperties:appDelegate.initialProps
                                 launchOptions:launchOptions];
    UIViewController *rootViewController = [appDelegate createRootViewController];

      // 5. 将 RN 根视图绑定到控制器
      [appDelegate setRootView:rootView
          toRootViewController:rootViewController];

      // 6. 设置窗口根控制器
      self.window.rootViewController = rootViewController;

      // 7. 兼容原有通过 AppDelegate.window 获取窗口的代码
      appDelegate.window = self.window;

      // 8. 显示窗口
      [self.window makeKeyAndVisible];

  
}

#pragma mark - Build Launch Options

- (NSDictionary *)buildLaunchOptions: (UISceneConnectionOptions *)connectionOptions appDelegate:(AppDelegate *)appDelegate {
    NSMutableDictionary *launchOptions = [NSMutableDictionary dictionary];

    // 保留 UIApplication 原有启动参数
    if (appDelegate.applicationLaunchOptions.count > 0) {
        [launchOptions addEntriesFromDictionary:
            appDelegate.applicationLaunchOptions];
    }

    // --------------------------------
    // URL Scheme 冷启动
    // --------------------------------

    UIOpenURLContext *urlContext = connectionOptions.URLContexts.anyObject;

    if (urlContext != nil) {

        launchOptions[UIApplicationLaunchOptionsURLKey] = urlContext.URL;

        NSString *sourceApplication = urlContext.options.sourceApplication;

        if (sourceApplication != nil) {
            launchOptions[UIApplicationLaunchOptionsSourceApplicationKey] = sourceApplication;
        }

        id annotation = urlContext.options.annotation;

        if (annotation != nil) {
            launchOptions[UIApplicationLaunchOptionsAnnotationKey] = annotation;
        }
    }

    // --------------------------------
    // Universal Links 冷启动
    // --------------------------------

    NSUserActivity *userActivity = connectionOptions.userActivities.anyObject;

    if (userActivity != nil) {

        launchOptions[UIApplicationLaunchOptionsUserActivityDictionaryKey] = @{
          userActivity.activityType : userActivity
        };

        launchOptions[UIApplicationLaunchOptionsUserActivityTypeKey] = userActivity.activityType;
    }

    return launchOptions;
}

#pragma mark - URL Scheme Warm Start
- (void)scene:(UIScene *)scene openURLContexts:(NSSet<UIOpenURLContext *> *)URLContexts
{
    NSLog(@"[Scene] openURLContexts");

    for (UIOpenURLContext *context in URLContexts) {

        NSMutableDictionary *options = [NSMutableDictionary dictionary];

        if (context.options.sourceApplication != nil) {
            options[UIApplicationOpenURLOptionsSourceApplicationKey] = context.options.sourceApplication;
        }

        if (context.options.annotation != nil) {
            options[UIApplicationOpenURLOptionsAnnotationKey] = context.options.annotation;
        }

        [RCTLinkingManager application: UIApplication.sharedApplication openURL:context.URL options:options];
      
    }
}

#pragma mark - Universal Links Warm Start

- (void)scene:(UIScene *)scene continueUserActivity:(NSUserActivity *)userActivity
{
    NSLog(@"[Scene] continueUserActivity: %@",
          userActivity.activityType);

    [RCTLinkingManager application: UIApplication.sharedApplication continueUserActivity:userActivity
        restorationHandler:^(NSArray<id<UIUserActivityRestoring>> *restorableObjects) {
            NSLog(@"[Scene] restorationHandler");
        }];
}

#pragma mark - Scene Lifecycle

- (void)sceneDidDisconnect:(UIScene *)scene {
    // Called as the scene is being released by the system.
    // This occurs shortly after the scene enters the background, or when its session is discarded.
    // Release any resources associated with this scene that can be re-created the next time the scene connects.
    // The scene may re-connect later, as its session was not necessarily discarded (see `application:didDiscardSceneSessions` instead).
}


- (void)sceneDidBecomeActive:(UIScene *)scene {
    // Called when the scene has moved from an inactive state to an active state.
    // Use this method to restart any tasks that were paused (or not yet started) when the scene was inactive.
}


- (void)sceneWillResignActive:(UIScene *)scene {
    // Called when the scene will move from an active state to an inactive state.
    // This may occur due to temporary interruptions (ex. an incoming phone call).
}


- (void)sceneWillEnterForeground:(UIScene *)scene {
    // Called as the scene transitions from the background to the foreground.
    // Use this method to undo the changes made on entering the background.
}


- (void)sceneDidEnterBackground:(UIScene *)scene {
    // Called as the scene transitions from the foreground to the background.
    // Use this method to save data, release shared resources, and store enough scene-specific state information
    // to restore the scene back to its current state.
}


@end
