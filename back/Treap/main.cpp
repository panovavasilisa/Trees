#pragma once
#include <iostream>
#include <sstream>
#include <string>
#include <ctime>
#include <random>
#include <chrono>
using std::cin, std::cout;
using std::string, std::stringstream, std::to_string;

namespace TreapNS {

std::mt19937_64 rng(std::chrono::steady_clock::now().time_since_epoch().count());

struct Node {
    int key;
    uint64_t priority;
    Node* left;
    Node* right;

    explicit Node(int k) :
        key(k), priority(rng()), left(nullptr), right(nullptr) {}
};

void split(Node* t, int key, Node*& a, Node*& b) {
    if (!t) {
        a = b = nullptr;
        return;
    }
    if (t->key < key) {
        a = t;
        split(t->right, key, a->right, b);
    } else {
        b = t;
        split(t->left, key, a, b->left);
    }
}

Node* merge(Node* a, Node* b) {
    if (!a) return b;
    if (!b) return a;
    if (a->priority > b->priority) {
        a->right = merge(a->right, b);
        return a;
    } else {
        b->left = merge(a, b->left);
        return b;
    }
}

Node* insert(Node* root, int key) {
    Node *a, *b;
    split(root, key, a, b);
    return merge(merge(a, new Node(key)), b);
}

Node* erase(Node* root, int key) {
    if (!root) return nullptr;
    if (key == root->key) {
        Node* result = merge(root->left, root->right);
        delete root;
        return result;
    }
    if (key < root->key) {
        root->left = erase(root->left, key);
    } else {
        root->right = erase(root->right, key);
    }
    return root;
}

bool contains(Node* root, int key) {
    while (root) {
        if (key == root->key) return true;
        if (key < root->key) {
            root = root->left;
        } else {
            root = root->right;
        }
    }
    return false;
}

void clear(Node*& root) {
    if (!root) return;
    clear(root->left);
    clear(root->right);
    delete root;
    root = nullptr;
}

string toJSON(Node* p) {
    if (!p) return "null";
    return "{\"key\":" + to_string(p->key) +
            ",\"priority\":" + to_string(p->priority % 1000) +
            ",\"left\":" + toJSON(p->left) +
            ",\"right\":" + toJSON(p->right) + "}";
}

}
