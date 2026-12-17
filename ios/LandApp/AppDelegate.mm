#import "AppDelegate.h"
#import "SceneDelegate.h"
#import <CodePush/CodePush.h>
#import <React/RCTBundleURLProvider.h>

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.applicationLaunchOptions = launchOptions ?: @{};
  self.moduleName = @"LandApp";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};
  self.automaticallyLoadReactNativeWindow = NO;
  
  Class cls = NSClassFromString(@"SceneDelegate");

      NSLog(@"[AppDelegate] SceneDelegate class = %@",
            cls ? NSStringFromClass(cls) : @"NIL");
  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
//  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
  return [CodePush bundleURL];
#endif
}

/*
 // Scene 两种方式
 // info.plist 静态配置， 不走application(_:configurationForConnecting:options:)
 <key>UIApplicationSceneManifest</key>
 <dict>
     <key>UIApplicationSupportsMultipleScenes</key>
     <false/>
     <key>UISceneConfigurations</key>
     <dict>
         <key>UIWindowSceneSessionRoleApplication</key>
         <array>
             <dict>
                 <key>UISceneConfigurationName</key>
                 <string>Default Configuration</string>
                 <key>UISceneClassName</key>
                 <string>UIWindowScene</string>
                 <key>UISceneDelegateClassName</key>
                 <string>SceneDelegate</string>
             </dict>
         </array>
     </dict>
 </dict>
 
 // 方式二: 动态配置 走application(_:configurationForConnecting:options:)
 <key>UIApplicationSceneManifest</key>
 <dict>
     <key>UIApplicationSupportsMultipleScenes</key>
     <false/>
    // 不配置 UISceneConfigurations
    // <key>UISceneConfigurations</key>
 </dict>
 */

#pragma mark - UISceneSession lifecycle

- (UISceneConfiguration *)application:(UIApplication *)application configurationForConnectingSceneSession:(UISceneSession *)connectingSceneSession options:(UISceneConnectionOptions *)options {
    // Called when a new scene session is being created.
    // Use this method to select a configuration to create the new scene with.
    UISceneConfiguration *config = connectingSceneSession.configuration;
    NSLog(@"[AppDelegate] configurationForConnectingSceneSession %@", config ? config.name : @"-");
    
    UISceneConfiguration *configuration = [UISceneConfiguration configurationWithName:@"Default Configuration" sessionRole:connectingSceneSession.role];
    if(!configuration){
      configuration = [[UISceneConfiguration alloc] initWithName:@"Default Configuration" sessionRole:connectingSceneSession.role];
      configuration.delegateClass = [SceneDelegate class];
    }
    
    return configuration;
}


- (void)application:(UIApplication *)application didDiscardSceneSessions:(NSSet<UISceneSession *> *)sceneSessions {
    // Called when the user discards a scene session.
    // If any sessions were discarded while the application was not running, this will be called shortly after application:didFinishLaunchingWithOptions.
    // Use this method to release any resources that were specific to the discarded scenes, as they will not return.
}

@end
